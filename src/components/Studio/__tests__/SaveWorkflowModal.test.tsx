import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { SaveWorkflowModal } from '../SaveWorkflowModal';
import { workflowsApi } from '../../../services/workflowsApi';
import { operatorApi } from '../../../services/operatorApi';
import { useStudioContext, buildValidatedGraph } from '../StudioContext';
import { useNotifications } from '../../../hooks';
import { useRole } from '../../../hooks/useRole';
import { isApiError } from '../../../utils/apiClient';

const saveWorkflowModalStyles = readFileSync(`${process.cwd()}/src/components/Studio/SaveWorkflowModal.css`, 'utf8');

vi.mock('../../../services/workflowsApi');
vi.mock('../../../services/operatorApi');
vi.mock('../StudioContext');
vi.mock('../../../hooks');
vi.mock('../../../hooks/useRole');
vi.mock('../../../utils/apiClient');

describe('SaveWorkflowModal', () => {
  const mockShowSuccess = vi.fn();
  const mockShowError = vi.fn();
  const mockSetSavedWorkflow = vi.fn();
  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(useStudioContext).mockReturnValue({
      workflow: { nodes: [], edges: [], nextNodeNumber: 1 },
      setSavedWorkflow: mockSetSavedWorkflow,
    } as unknown as ReturnType<typeof useStudioContext>);

    vi.mocked(useNotifications).mockReturnValue({
      showNotification: vi.fn(),
      showSuccess: mockShowSuccess,
      showError: mockShowError,
      showInfo: vi.fn(),
      showWarning: vi.fn(),
      hideNotification: vi.fn(),
    });

    vi.mocked(useRole).mockReturnValue({
      role: 'admin',
      isAdmin: true,
      isUser: false,
      hasRole: vi.fn(),
      isAuthenticated: true,
      userGroups: [],
    });

    // The modal builds its graph through the conflict-validating helper;
    // default to a clean graph so each test starts saveable.
    vi.mocked(buildValidatedGraph).mockReturnValue({ graph: {} });
    vi.mocked(operatorApi.getGroups).mockResolvedValue({ groups: [] });

    vi.mocked(isApiError).mockImplementation(
      (err: unknown): err is import('../../../utils/apiClient').ApiError =>
        err instanceof Error && typeof (err as unknown as Record<string, unknown>).status === 'number',
    );
  });

  it('shows inline validation error and alert when create returns 409', async () => {
    const conflictError = Object.assign(new Error('conflict'), {
      status: 409,
      statusText: 'Conflict',
    });
    vi.mocked(workflowsApi.createWorkflow).mockRejectedValue(conflictError);

    const user = userEvent.setup();
    render(
      <SaveWorkflowModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />,
    );

    const nameInput = screen.getByPlaceholderText('e.g., network-chaos-suite');
    await user.type(nameInput, 'duplicate-workflow');

    const saveButton = screen.getByRole('button', { name: /save/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(workflowsApi.createWorkflow).toHaveBeenCalledOnce();
    });

    await waitFor(() => {
      expect(
        screen.getByText('"duplicate-workflow" already exists. Please choose a different name.'),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText('A workflow named "duplicate-workflow" already exists.'),
    ).toBeInTheDocument();
  });

  it('does not call showError for 409 conflicts (uses inline alert instead)', async () => {
    const conflictError = Object.assign(new Error('conflict'), {
      status: 409,
      statusText: 'Conflict',
    });
    vi.mocked(workflowsApi.createWorkflow).mockRejectedValue(conflictError);

    const user = userEvent.setup();
    render(
      <SaveWorkflowModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />,
    );

    await user.type(screen.getByPlaceholderText('e.g., network-chaos-suite'), 'dup-name');
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(workflowsApi.createWorkflow).toHaveBeenCalledOnce();
    });

    expect(mockShowError).not.toHaveBeenCalled();
  });

  it('calls showError for non-409 errors', async () => {
    const serverError = Object.assign(new Error('Internal error'), {
      status: 500,
      statusText: 'Internal Server Error',
    });
    vi.mocked(workflowsApi.createWorkflow).mockRejectedValue(serverError);

    const user = userEvent.setup();
    render(
      <SaveWorkflowModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />,
    );

    await user.type(screen.getByPlaceholderText('e.g., network-chaos-suite'), 'my-workflow');
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(mockShowError).toHaveBeenCalledWith(
        'Save failed',
        'Internal error',
      );
    });
  });

  it('saves visible category selections with the workflow template', async () => {
    vi.mocked(useStudioContext).mockReturnValue({
      workflow: { nodes: [], edges: [], nextNodeNumber: 1 },
      setSavedWorkflow: mockSetSavedWorkflow,
      selectedCategories: ['network', 'private-category'],
      visibleCategories: [{ name: 'network', availableToAll: true }],
      categoryLoadStatus: 'ready',
    } as unknown as ReturnType<typeof useStudioContext>);
    vi.mocked(workflowsApi.createWorkflow).mockResolvedValue({ message: 'ok', workflowId: 'w1' });
    const user = userEvent.setup();
    render(<SaveWorkflowModal isOpen onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    await user.type(screen.getByPlaceholderText('e.g., network-chaos-suite'), 'network-workflow');
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(workflowsApi.createWorkflow).toHaveBeenCalledWith(expect.objectContaining({
        categories: ['network'],
      }));
    });
    expect(mockSetSavedWorkflow).toHaveBeenCalledWith(expect.objectContaining({ categories: ['network'] }));
  });

  it('does not close the modal on 409 conflict', async () => {
    const conflictError = Object.assign(new Error('conflict'), {
      status: 409,
      statusText: 'Conflict',
    });
    vi.mocked(workflowsApi.createWorkflow).mockRejectedValue(conflictError);

    const user = userEvent.setup();
    render(
      <SaveWorkflowModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />,
    );

    await user.type(screen.getByPlaceholderText('e.g., network-chaos-suite'), 'dup-name');
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(workflowsApi.createWorkflow).toHaveBeenCalledOnce();
    });

    expect(mockOnClose).not.toHaveBeenCalled();
    expect(mockOnSuccess).not.toHaveBeenCalled();
  });

  it('refuses to save a workflow with conflicting file mounts and explains why', async () => {
    // Regression: a layout carrying one file mounted at two paths (possible
    // via the lossless import path or hand-edited files) must never be
    // stored — the graph's fileId-keyed volumes map would silently keep
    // only one path, and the stored graph would diverge from the stored
    // studioLayout. The modal surfaces the conflict and never calls
    // createWorkflow.
    vi.mocked(buildValidatedGraph).mockReturnValueOnce({
      error: 'Cannot save: Node "conflict-node" mounts file shared-file at two different paths '
        + '(/home/krkn/alerts.yaml, /home/krkn/metrics.yaml) for fields ALERTS_PATH, METRICS_PATH.',
    });

    const user = userEvent.setup();
    render(<SaveWorkflowModal isOpen onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    await user.type(screen.getByPlaceholderText('e.g., network-chaos-suite'), 'my-workflow');
    await user.click(screen.getByRole('button', { name: /save/i }));

    expect(await screen.findByText(/shared-file at two different paths/)).toBeInTheDocument();
    expect(workflowsApi.createWorkflow).not.toHaveBeenCalled();
    expect(mockSetSavedWorkflow).not.toHaveBeenCalled();
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it('renders the group-select toggle with full-width text and matching label ID', async () => {
    const user = userEvent.setup();
    render(
      <SaveWorkflowModal isOpen onClose={mockOnClose} onSuccess={mockOnSuccess} />,
    );

    await user.click(screen.getByRole('radio', { name: 'Assign to group' }));

    const toggle = document.querySelector('.save-workflow-group-select-toggle');
    expect(toggle).toBeInTheDocument();
    expect(toggle).toHaveClass('save-workflow-group-select-toggle');

    const toggleText = toggle?.querySelector('.pf-v5-c-menu-toggle__text');
    expect(toggleText).toBeInTheDocument();
    expect(saveWorkflowModalStyles).toMatch(
      /\.save-workflow-group-select-toggle\s+\.pf-v5-c-menu-toggle__text\s*\{\s*width:\s*100%;?\s*\}/,
    );

    const groupInput = document.getElementById('group-search');
    expect(groupInput).toBeInTheDocument();
    expect(document.querySelector('label[for="group-search"]')).toBeInTheDocument();
  });

  const workflowWithTriggerToken = {
    workflow: {
      nodes: [
        {
          nodeId: 'wait-for-trigger',
          nodeType: 'trigger',
          status: 'configured',
          config: {
            scenarioFormValues: { TRIGGER_HTTP_BEARER_TOKEN: 'secret-token' },
          },
        },
      ],
      edges: [],
      nextNodeNumber: 2,
    },
    setSavedWorkflow: mockSetSavedWorkflow,
  } as unknown as ReturnType<typeof useStudioContext>;

  it('blocks public sharing when the workflow contains a secret trigger token', async () => {
    vi.mocked(useStudioContext).mockReturnValue(workflowWithTriggerToken);
    const user = userEvent.setup();
    render(
      <SaveWorkflowModal isOpen onClose={mockOnClose} onSuccess={mockOnSuccess} />,
    );

    // The warning explains why public sharing is unavailable.
    expect(screen.getByText('Public sharing disabled')).toBeInTheDocument();
    expect(screen.getByText(/TRIGGER_HTTP_BEARER_TOKEN/)).toBeInTheDocument();

    // Public is disabled and group access is selected instead.
    expect(screen.getByRole('radio', { name: 'Public (available to all users)' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Assign to group' })).toBeChecked();

    // Saving without a group shows the group error instead of submitting a
    // public workflow carrying the token.
    await user.type(screen.getByPlaceholderText('e.g., network-chaos-suite'), 'token-workflow');
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(screen.getByText('Group selection is required')).toBeInTheDocument();
    });
    expect(workflowsApi.createWorkflow).not.toHaveBeenCalled();
  });

  it('keeps public sharing available when no secret trigger values are present', () => {
    render(
      <SaveWorkflowModal isOpen onClose={mockOnClose} onSuccess={mockOnSuccess} />,
    );

    expect(screen.queryByText('Public sharing disabled')).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Public (available to all users)' })).toBeEnabled();
    expect(screen.getByRole('radio', { name: 'Public (available to all users)' })).toBeChecked();
  });
});
