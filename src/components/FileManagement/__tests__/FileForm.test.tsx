import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { FileForm } from '../FileForm';

const fileFormStyles = readFileSync(`${process.cwd()}/src/components/FileManagement/FileForm.css`, 'utf8');

// Mock operatorApi
vi.mock('../../../services/operatorApi', () => ({
  operatorApi: {
    createFile: vi.fn(),
    updateFile: vi.fn(),
    getFile: vi.fn(),
    getGroups: vi.fn().mockResolvedValue({ groups: [] }),
    getCategories: vi.fn().mockResolvedValue({ categories: [], total: 0 }),
  },
}));

// Mock useRole
vi.mock('../../../hooks/useRole', () => ({
  useRole: () => ({ isAdmin: true }),
}));

import { operatorApi } from '../../../services/operatorApi';

/**
 * Creates an ApiError compatible with isApiError() checks.
 * isApiError expects: err instanceof Error && typeof err.status === 'number'
 */
function createApiError(message: string, status: number, statusText: string): Error & { status: number; statusText: string } {
  return Object.assign(new Error(message), { status, statusText });
}

const defaultProps = {
  mode: 'create' as const,
  onSuccess: vi.fn(),
  onCancel: vi.fn(),
};

describe('FileForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (operatorApi.getGroups as ReturnType<typeof vi.fn>).mockResolvedValue({ groups: [] });
    (operatorApi.getCategories as ReturnType<typeof vi.fn>).mockResolvedValue({ categories: [], total: 0 });
  });

  /**
   * Helper: fill in required form fields (file name and content) then submit.
   */
  async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>, fileName = 'test-file.yaml', content = 'some content') {
    const filenameInput = screen.getByRole('textbox', { name: /file name/i });
    const contentInput = document.querySelector('#content-input') as HTMLTextAreaElement;

    await user.type(filenameInput, fileName);
    await user.type(contentInput, content);
    await user.click(screen.getByRole('button', { name: /create file/i }));
  }

  it('shows validation error when create returns 409', async () => {
    const user = userEvent.setup();
    const fileName = 'duplicate.yaml';

    (operatorApi.createFile as ReturnType<typeof vi.fn>).mockRejectedValue(
      createApiError('Conflict', 409, 'Conflict'),
    );

    render(<FileForm {...defaultProps} />);
    await fillAndSubmit(user, fileName);

    await waitFor(() => {
      // The inline alert error message
      expect(
        screen.getByText(`The file name "${fileName}" is already taken.`),
      ).toBeInTheDocument();

      // The field-level validation error
      expect(
        screen.getByText(
          `A file named "${fileName}" already exists. Please choose a different name.`,
        ),
      ).toBeInTheDocument();
    });
  });

  it('shows permission error when create returns 403', async () => {
    const user = userEvent.setup();

    (operatorApi.createFile as ReturnType<typeof vi.fn>).mockRejectedValue(
      createApiError('Forbidden', 403, 'Forbidden'),
    );

    render(<FileForm {...defaultProps} />);
    await fillAndSubmit(user);

    await waitFor(() => {
      expect(
        screen.getByText('You do not have permission to perform this action'),
      ).toBeInTheDocument();
    });
  });

  it('shows generic error for other API errors', async () => {
    const user = userEvent.setup();

    (operatorApi.createFile as ReturnType<typeof vi.fn>).mockRejectedValue(
      createApiError('Internal Server Error', 500, 'Internal Server Error'),
    );

    render(<FileForm {...defaultProps} />);
    await fillAndSubmit(user);

    await waitFor(() => {
      expect(
        screen.getByText('Internal Server Error'),
      ).toBeInTheDocument();
    });
  });

  it('keeps the stored file type when the field is untouched on edit', async () => {
    const user = userEvent.setup();
    (operatorApi.getFile as ReturnType<typeof vi.fn>).mockResolvedValue({
      fileId: 'legacy-file',
      fileName: 'legacy-config.yaml',
      content: 'key: value',
      availableToAll: true,
      fileType: 'config',
    });
    (operatorApi.updateFile as ReturnType<typeof vi.fn>).mockResolvedValue({ fileId: 'legacy-file' });

    render(
      <FileForm
        mode="edit"
        initialData={{ fileId: 'legacy-file', fileName: 'legacy-config.yaml', availableToAll: true }}
        onSuccess={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await screen.findByDisplayValue('legacy-config.yaml');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(operatorApi.updateFile).toHaveBeenCalledTimes(1);
    });
    // The type field was never touched: omit fileType so the operator keeps
    // the stored value instead of replacing it.
    const payload = (operatorApi.updateFile as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(payload.fileType).toBeUndefined();
  });

  it('lets both typeahead inputs fill the full width of their toggles', async () => {
    const user = userEvent.setup();
    const { container } = render(<FileForm {...defaultProps} />);

    const fileTypeToggle = container.querySelector('#file-type-input')?.closest('.file-form-select-toggle');
    expect(fileTypeToggle).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Assign to group' }));

    const toggles = container.querySelectorAll('.file-form-select-toggle');
    expect(toggles).toHaveLength(2);
    toggles.forEach((toggle) => {
      expect(toggle.querySelector('.pf-v5-c-menu-toggle__text')).toBeInTheDocument();
    });

    expect(fileFormStyles).toMatch(
      /\.file-form-select-toggle\s+\.pf-v5-c-menu-toggle__text\s*\{[^}]*flex:\s*1;/,
    );
  });

  it('sends the selected categories when creating a file', async () => {
    const user = userEvent.setup();
    (operatorApi.getCategories as ReturnType<typeof vi.fn>).mockResolvedValue({
      categories: [{ name: 'network-chaos', availableToAll: true }],
      total: 1,
    });
    (operatorApi.createFile as ReturnType<typeof vi.fn>).mockResolvedValue({ message: 'ok', fileId: 'f1' });

    render(<FileForm {...defaultProps} />);

    const categoryToggle = await screen.findByRole('button', { name: 'Categories' });
    await user.click(categoryToggle);
    await user.click(screen.getByRole('checkbox', { name: 'network-chaos' }));
    await fillAndSubmit(user);

    await waitFor(() => {
      expect(operatorApi.createFile).toHaveBeenCalledWith(
        expect.objectContaining({ categories: ['network-chaos'] }),
      );
    });
  });

  it('sends existing categories when editing, including ones the user cannot see', async () => {
    const user = userEvent.setup();
    (operatorApi.getCategories as ReturnType<typeof vi.fn>).mockResolvedValue({
      categories: [{ name: 'network-chaos', availableToAll: true }],
      total: 1,
    });
    (operatorApi.getFile as ReturnType<typeof vi.fn>).mockResolvedValue({
      fileId: 'categorized-file',
      fileName: 'rules.yaml',
      content: 'key: value',
      availableToAll: true,
      categories: ['network-chaos', 'admin-only-category'],
    });
    (operatorApi.updateFile as ReturnType<typeof vi.fn>).mockResolvedValue({ fileId: 'categorized-file' });

    render(
      <FileForm
        mode="edit"
        initialData={{ fileId: 'categorized-file', fileName: 'rules.yaml', availableToAll: true }}
        onSuccess={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await screen.findByDisplayValue('rules.yaml');
    await screen.findByRole('button', { name: 'Categories' });
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(operatorApi.updateFile).toHaveBeenCalledWith(
        'categorized-file',
        expect.objectContaining({ categories: ['network-chaos', 'admin-only-category'] }),
      );
    });
  });

  it('omits categories when the category list fails to load so existing ones are preserved', async () => {
    const user = userEvent.setup();
    (operatorApi.getCategories as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('forbidden'));
    (operatorApi.getFile as ReturnType<typeof vi.fn>).mockResolvedValue({
      fileId: 'categorized-file',
      fileName: 'rules.yaml',
      content: 'key: value',
      availableToAll: true,
      categories: ['network-chaos'],
    });
    (operatorApi.updateFile as ReturnType<typeof vi.fn>).mockResolvedValue({ fileId: 'categorized-file' });

    render(
      <FileForm
        mode="edit"
        initialData={{ fileId: 'categorized-file', fileName: 'rules.yaml', availableToAll: true }}
        onSuccess={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await screen.findByDisplayValue('rules.yaml');
    await screen.findByText('Categories could not be loaded');
    // Edit mode omits the field, so the message must not claim removal.
    expect(screen.getByText(/The existing categories will be kept unchanged/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => expect(operatorApi.updateFile).toHaveBeenCalled());
    const payload = (operatorApi.updateFile as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(payload).not.toHaveProperty('categories');
  });

  it('omits categories when the edit response does not include them', async () => {
    const user = userEvent.setup();
    (operatorApi.getCategories as ReturnType<typeof vi.fn>).mockResolvedValue({
      categories: [{ name: 'network-chaos', availableToAll: true }],
      total: 1,
    });
    // An operator that predates file categories omits the field entirely.
    (operatorApi.getFile as ReturnType<typeof vi.fn>).mockResolvedValue({
      fileId: 'legacy-file',
      fileName: 'legacy.yaml',
      content: 'key: value',
      availableToAll: true,
    });
    (operatorApi.updateFile as ReturnType<typeof vi.fn>).mockResolvedValue({ fileId: 'legacy-file' });

    render(
      <FileForm
        mode="edit"
        initialData={{ fileId: 'legacy-file', fileName: 'legacy.yaml', availableToAll: true }}
        onSuccess={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await screen.findByDisplayValue('legacy.yaml');
    await screen.findByRole('button', { name: 'Categories' });
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => expect(operatorApi.updateFile).toHaveBeenCalled());
    const payload = (operatorApi.updateFile as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(payload).not.toHaveProperty('categories');
  });

  it('hides the category control when the operator does not support categories', async () => {
    (operatorApi.getCategories as ReturnType<typeof vi.fn>).mockResolvedValue({
      categories: [{ name: 'network-chaos', availableToAll: true }],
      total: 1,
    });

    render(<FileForm {...defaultProps} categoriesSupported={false} />);

    await screen.findByRole('textbox', { name: /file name/i });
    expect(screen.queryByRole('button', { name: 'Categories' })).not.toBeInTheDocument();
  });

  it('sends the normalized file type when creating a file', async () => {
    const user = userEvent.setup();
    (operatorApi.createFile as ReturnType<typeof vi.fn>).mockResolvedValue({ message: 'ok', fileId: 'f1' });

    render(<FileForm {...defaultProps} />);

    await user.type(screen.getByRole('textbox', { name: /file type/i }), 'Kube Config');
    await fillAndSubmit(user);

    await waitFor(() => {
      expect(operatorApi.createFile).toHaveBeenCalledWith(
        expect.objectContaining({ fileType: 'kube-config' }),
      );
    });
  });

  it('initializes and updates the file type when editing', async () => {
    const user = userEvent.setup();
    (operatorApi.getFile as ReturnType<typeof vi.fn>).mockResolvedValue({
      fileId: 'typed-file',
      fileName: 'rules.yaml',
      content: 'key: value',
      availableToAll: true,
      fileType: 'metrics',
    });
    (operatorApi.updateFile as ReturnType<typeof vi.fn>).mockResolvedValue({ fileId: 'typed-file' });

    render(
      <FileForm
        mode="edit"
        initialData={{ fileId: 'typed-file', fileName: 'rules.yaml', availableToAll: true }}
        onSuccess={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await screen.findByDisplayValue('rules.yaml');
    const fileTypeInput = screen.getByRole('textbox', { name: /file type/i });
    expect(fileTypeInput).toHaveValue('metrics');

    await user.clear(fileTypeInput);
    await user.type(fileTypeInput, 'alerts');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(operatorApi.updateFile).toHaveBeenCalledWith(
        'typed-file',
        expect.objectContaining({ fileType: 'alerts' }),
      );
    });
  });

  it('does not rewrite an untouched file type on an unrelated edit', async () => {
    const user = userEvent.setup();
    // The operator stores "Alerts_Team" as-is; an unrelated edit must not
    // silently rewrite it to the normalized "alerts_team".
    (operatorApi.getFile as ReturnType<typeof vi.fn>).mockResolvedValue({
      fileId: 'typed-file',
      fileName: 'alerts.yaml',
      content: 'key: value',
      availableToAll: true,
      fileType: 'Alerts_Team',
    });
    (operatorApi.updateFile as ReturnType<typeof vi.fn>).mockResolvedValue({ fileId: 'typed-file' });

    render(
      <FileForm
        mode="edit"
        initialData={{ fileId: 'typed-file', fileName: 'alerts.yaml', availableToAll: true }}
        onSuccess={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await screen.findByDisplayValue('alerts.yaml');
    expect(screen.getByRole('textbox', { name: /file type/i })).toHaveValue('Alerts_Team');

    // Change only the description; leave the file type field untouched.
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'Team alerts config');

    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(operatorApi.updateFile).toHaveBeenCalledTimes(1);
    });
    const payload = (operatorApi.updateFile as ReturnType<typeof vi.fn>).mock.calls[0][1];
    // An omitted fileType tells the operator to keep the stored value.
    expect(payload.fileType).toBeUndefined();
    expect(payload.description).toBe('Team alerts config');
  });

  it('sends an empty file type when the field is cleared while editing', async () => {
    const user = userEvent.setup();
    (operatorApi.getFile as ReturnType<typeof vi.fn>).mockResolvedValue({
      fileId: 'typed-file',
      fileName: 'rules.yaml',
      content: 'key: value',
      availableToAll: true,
      fileType: 'metrics',
    });
    (operatorApi.updateFile as ReturnType<typeof vi.fn>).mockResolvedValue({ fileId: 'typed-file' });

    render(
      <FileForm
        mode="edit"
        initialData={{ fileId: 'typed-file', fileName: 'rules.yaml', availableToAll: true }}
        onSuccess={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await screen.findByDisplayValue('rules.yaml');
    await user.clear(screen.getByRole('textbox', { name: /file type/i }));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(operatorApi.updateFile).toHaveBeenCalledWith(
        'typed-file',
        expect.objectContaining({ fileType: '' }),
      );
    });
  });

  it('rejects a file type with no letters or numbers', async () => {
    const user = userEvent.setup();

    render(<FileForm {...defaultProps} />);

    await user.type(screen.getByRole('textbox', { name: /file type/i }), '!!!');
    await fillAndSubmit(user);

    expect(await screen.findByText('Enter at least one letter or number')).toBeInTheDocument();
    expect(operatorApi.createFile).not.toHaveBeenCalled();
  });
});

describe('FileForm file types', () => {
  const defaultProps = {
    mode: 'create' as const,
    onSuccess: vi.fn(),
    onCancel: vi.fn(),
  };

  it('offers previously used file types while typing', async () => {
    const user = userEvent.setup();
    render(<FileForm {...defaultProps} fileTypes={['alerts', 'metrics']} />);

    const input = screen.getByRole('textbox', { name: /file type/i });
    await user.click(input);

    expect(await screen.findByRole('option', { name: 'alerts' })).toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: 'metrics' }));

    expect(input).toHaveValue('metrics');
  });

  it('offers to create a file type that is not in use yet', async () => {
    const user = userEvent.setup();
    render(<FileForm {...defaultProps} fileTypes={['alerts']} />);

    const input = screen.getByRole('textbox', { name: /file type/i });
    await user.type(input, 'Kube Config');

    await user.click(await screen.findByRole('option', { name: /Create "kube-config"/ }));

    expect(input).toHaveValue('kube-config');
  });
});
