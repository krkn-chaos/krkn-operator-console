import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { WorkflowDetailsPanel } from './WorkflowDetailsPanel';
import { useStudioContext, buildValidatedGraph } from './StudioContext';
import { workflowsApi } from '../../services/workflowsApi';
import { operatorApi } from '../../services/operatorApi';

vi.mock('./StudioContext', () => ({
  useStudioContext: vi.fn(),
  buildGraph: vi.fn(() => ({})),
  buildValidatedGraph: vi.fn(() => ({ graph: {} })),
  mergeVisibleCategorySelection: vi.fn((saved: string[] = [], selected: string[], visible: { name: string }[]) => [
    ...saved.filter((name) => !visible.some((category) => category.name === name)),
    ...selected.filter((name) => visible.some((category) => category.name === name)),
  ].sort()),
}));

vi.mock('../../hooks', () => ({
  useNotifications: vi.fn(() => ({
    showSuccess: mockShowSuccess,
    showError: mockShowError,
  })),
}));

vi.mock('../../hooks/useRole', () => ({
  useRole: vi.fn(() => ({ isAdmin: true })),
}));

vi.mock('../../services/workflowsApi', () => ({
  workflowsApi: {
    updateWorkflow: vi.fn(),
  },
}));

vi.mock('../../services/operatorApi', () => ({
  operatorApi: {
    getGroups: vi.fn(),
  },
}));

const mockShowSuccess = vi.fn();
const mockShowError = vi.fn();
const mockSetSavedWorkflow = vi.fn();
const mockSetIsEditingDetails = vi.fn();

const baseSavedWorkflow = {
  workflowId: 'w1',
  workflowName: 'test-workflow',
  description: 'A test workflow',
  availableToAll: true,
  groups: undefined as string[] | undefined,
  savedAt: '2024-01-15T12:00:00.000Z',
};

const baseWorkflow = {
  nodes: [],
  edges: [],
  nextNodeNumber: 1,
};

function makeContext(overrides: Partial<ReturnType<typeof useStudioContext>> = {}) {
  return {
    savedWorkflow: baseSavedWorkflow,
    setSavedWorkflow: mockSetSavedWorkflow,
    workflow: baseWorkflow,
    isEditingDetails: false,
    setIsEditingDetails: mockSetIsEditingDetails,
    ...overrides,
  } as ReturnType<typeof useStudioContext>;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useStudioContext).mockReturnValue(makeContext());
  vi.mocked(operatorApi.getGroups).mockResolvedValue({ groups: [] });
  vi.mocked(workflowsApi.updateWorkflow).mockResolvedValue({ message: 'ok', workflowId: 'w1' });
});

describe('WorkflowDetailsPanel', () => {
  it('returns null when no savedWorkflow', () => {
    vi.mocked(useStudioContext).mockReturnValue(makeContext({ savedWorkflow: null }));

    const { container } = render(<WorkflowDetailsPanel />);
    expect(container.innerHTML).toBe('');
  });

  it('shows read-only details when not editing', () => {
    render(<WorkflowDetailsPanel />);

    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('test-workflow')).toBeInTheDocument();
    expect(screen.getByText('Description')).toBeInTheDocument();
    expect(screen.getByText('A test workflow')).toBeInTheDocument();
    expect(screen.getByText('Visibility')).toBeInTheDocument();
    expect(screen.getByText('Public')).toBeInTheDocument();
    expect(screen.getByText('Last saved')).toBeInTheDocument();
  });

  it('shows "No description" in italics when description is empty', () => {
    vi.mocked(useStudioContext).mockReturnValue(
      makeContext({
        savedWorkflow: { ...baseSavedWorkflow, description: undefined },
      })
    );

    render(<WorkflowDetailsPanel />);
    expect(screen.getByText('No description')).toBeInTheDocument();
  });

  it('shows group label when not public', () => {
    vi.mocked(useStudioContext).mockReturnValue(
      makeContext({
        savedWorkflow: { ...baseSavedWorkflow, availableToAll: false, groups: ['team-alpha'] },
      })
    );

    render(<WorkflowDetailsPanel />);
    expect(screen.getByText('team-alpha')).toBeInTheDocument();
  });

  it('auto-expands panel when isEditingDetails becomes true', () => {
    // Start with editing = true; the useEffect should set isExpanded = true
    vi.mocked(useStudioContext).mockReturnValue(
      makeContext({ isEditingDetails: true })
    );

    render(<WorkflowDetailsPanel />);

    // When editing, editable fields are shown (Name input, Save button)
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
    // The section should be expanded and showing "Workflow details"
    expect(screen.getByText('Workflow details')).toBeInTheDocument();
  });

  it('toggle is blocked during editing (clicking does not collapse)', async () => {
    const user = userEvent.setup();

    vi.mocked(useStudioContext).mockReturnValue(
      makeContext({ isEditingDetails: true })
    );

    render(<WorkflowDetailsPanel />);

    // The save button confirms we are in editing mode and the section is expanded
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();

    // Click the toggle to try to collapse
    const toggle = screen.getByText('Workflow details');
    await user.click(toggle);

    // The save button should still be visible (section did not collapse)
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
  });

  it('shows editable fields when isEditingDetails is true', () => {
    vi.mocked(useStudioContext).mockReturnValue(
      makeContext({ isEditingDetails: true })
    );

    render(<WorkflowDetailsPanel />);

    // Name input should be pre-filled with savedWorkflow.workflowName
    const nameInput = screen.getByDisplayValue('test-workflow');
    expect(nameInput).toBeInTheDocument();

    // Description textarea should be pre-filled
    const descInput = screen.getByDisplayValue('A test workflow');
    expect(descInput).toBeInTheDocument();

    // Visibility radios (admin sees Public/Group)
    expect(screen.getByLabelText('Public')).toBeInTheDocument();
    expect(screen.getByLabelText('Group')).toBeInTheDocument();

    // Save and Cancel buttons
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  it('refuses to update when the workflow has conflicting file mounts', async () => {
    // Regression: a layout carrying one file mounted at two paths (possible
    // via import or hand-edited files) must never be stored — the graph's
    // fileId-keyed volumes map would silently keep only one path, and the
    // stored graph would diverge from the stored studioLayout.
    vi.mocked(useStudioContext).mockReturnValue(makeContext({ isEditingDetails: true }));
    vi.mocked(buildValidatedGraph).mockReturnValueOnce({
      error: 'Cannot save: Node "conflict-node" mounts file shared-file at two different paths '
        + '(/home/krkn/alerts.yaml, /home/krkn/metrics.yaml) for fields ALERTS_PATH, METRICS_PATH.',
    });

    const user = userEvent.setup();
    render(<WorkflowDetailsPanel />);

    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(mockShowError).toHaveBeenCalledWith('Update blocked', expect.stringContaining('shared-file'));
    });
    expect(workflowsApi.updateWorkflow).not.toHaveBeenCalled();
    expect(mockSetSavedWorkflow).not.toHaveBeenCalled();
  });

  it('shows validation error for empty name', async () => {
    const user = userEvent.setup();
    vi.mocked(useStudioContext).mockReturnValue(
      makeContext({ isEditingDetails: true })
    );

    render(<WorkflowDetailsPanel />);

    // Clear the name field
    const nameInput = screen.getByDisplayValue('test-workflow');
    await user.clear(nameInput);

    // Click save
    await user.click(screen.getByRole('button', { name: /save/i }));

    // Validation error should appear
    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeInTheDocument();
    });

    // updateWorkflow should NOT have been called
    expect(workflowsApi.updateWorkflow).not.toHaveBeenCalled();
  });

  it('shows validation error for invalid filename characters', async () => {
    const user = userEvent.setup();

    vi.mocked(useStudioContext).mockReturnValue(
      makeContext({ isEditingDetails: true })
    );

    render(<WorkflowDetailsPanel />);

    const nameInput = screen.getByDisplayValue('test-workflow');
    await user.clear(nameInput);
    await user.type(nameInput, 'invalid name!');

    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Only alphanumeric characters, hyphens, underscores, and dots are allowed')
      ).toBeInTheDocument();
    });
  });

  it('save button calls workflowsApi.updateWorkflow and setSavedWorkflow', async () => {
    const user = userEvent.setup();

    vi.mocked(useStudioContext).mockReturnValue(
      makeContext({ isEditingDetails: true })
    );

    render(<WorkflowDetailsPanel />);

    // Modify the name
    const nameInput = screen.getByDisplayValue('test-workflow');
    await user.clear(nameInput);
    await user.type(nameInput, 'updated-workflow');

    // Click Save
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(workflowsApi.updateWorkflow).toHaveBeenCalledWith('w1', expect.objectContaining({
        workflowName: 'updated-workflow',
        availableToAll: true,
      }));
    });

    expect(mockSetSavedWorkflow).toHaveBeenCalledWith(
      expect.objectContaining({
        workflowId: 'w1',
        workflowName: 'updated-workflow',
        availableToAll: true,
        savedAt: expect.any(String),
      }),
      expect.objectContaining({
        nodes: expect.any(Array),
        edges: expect.any(Array),
      })
    );

    expect(mockShowSuccess).toHaveBeenCalledWith(
      'Workflow updated',
      '"updated-workflow" updated successfully'
    );

    expect(mockSetIsEditingDetails).toHaveBeenCalledWith(false);
  });

  it('preserves saved categories that are not visible during an update', async () => {
    const user = userEvent.setup();

    vi.mocked(useStudioContext).mockReturnValue(makeContext({
      isEditingDetails: true,
      selectedCategories: ['network'],
      visibleCategories: [{ name: 'network', availableToAll: true }],
      categoryLoadStatus: 'ready',
      savedWorkflow: { ...baseSavedWorkflow, categories: ['network', 'private-category'] },
    }));

    render(<WorkflowDetailsPanel />);
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(workflowsApi.updateWorkflow).toHaveBeenCalledWith('w1', expect.objectContaining({
        categories: ['network', 'private-category'],
      }));
    });
  });

  it('shows error notification when save fails', async () => {
    const user = userEvent.setup();

    vi.mocked(workflowsApi.updateWorkflow).mockRejectedValue(new Error('Server error'));

    vi.mocked(useStudioContext).mockReturnValue(
      makeContext({ isEditingDetails: true })
    );

    render(<WorkflowDetailsPanel />);

    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(mockShowError).toHaveBeenCalledWith('Update failed', 'Server error');
    });
  });

  it('cancel resets isEditingDetails to false', async () => {
    const user = userEvent.setup();

    vi.mocked(useStudioContext).mockReturnValue(
      makeContext({ isEditingDetails: true })
    );

    render(<WorkflowDetailsPanel />);

    await user.click(screen.getByRole('button', { name: /cancel/i }));

    expect(mockSetIsEditingDetails).toHaveBeenCalledWith(false);
  });
});
