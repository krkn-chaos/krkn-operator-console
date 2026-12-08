import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MCPClientsCard } from '../MCPClientsCard';
import { mcpClientsApi } from '../../../services/mcpClientsApi';
import { useNotifications } from '../../../hooks/useNotifications';
import type { ListMCPClientsResponse, MCPClientDetails } from '../../../types/api';

vi.mock('../../../services/mcpClientsApi');
vi.mock('../../../hooks/useNotifications');

const TOKEN = 'krkn-mcp-client-secret-token-value';

/** Builds an ApiError-shaped rejection the way apiClient does. */
const apiError = (status: number, message: string) =>
  Object.assign(new Error(message), { status, statusText: '' });

const now = Date.now();
const isoFromNow = (days: number) => new Date(now + days * 86400000).toISOString();

const baseMCPClient = (overrides: Partial<MCPClientDetails> = {}): MCPClientDetails => ({
  name: 'ci-runner',
  description: 'CI pipeline MCP client',
  disabled: false,
  groups: ['dev-team'],
  tokenId: 'token-1',
  tokenIssuedAt: isoFromNow(-1),
  tokenExpiresAt: isoFromNow(60),
  lastUsedAt: new Date(now).toISOString(),
  createdAt: isoFromNow(-30),
  ...overrides,
});

const listResponse = (mcpClients: MCPClientDetails[], mcpEnabled = true): ListMCPClientsResponse => ({
  mcpClients,
  total: mcpClients.length,
  mcpEnabled,
});

describe('MCPClientsCard', () => {
  const mockShowSuccess = vi.fn();
  const mockShowError = vi.fn();
  const mockShowWarning = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useNotifications).mockReturnValue({
      showNotification: vi.fn(),
      showSuccess: mockShowSuccess,
      showError: mockShowError,
      showWarning: mockShowWarning,
      showInfo: vi.fn(),
      hideNotification: vi.fn(),
    });
  });

  it('shows a spinner while loading', () => {
    vi.mocked(mcpClientsApi.listMCPClients).mockReturnValue(new Promise(() => {}));

    render(<MCPClientsCard />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('renders the MCP client list with details', async () => {
    vi.mocked(mcpClientsApi.listMCPClients).mockResolvedValue(
      listResponse([baseMCPClient()])
    );

    render(<MCPClientsCard />);

    await waitFor(() => {
      expect(screen.getByText('ci-runner')).toBeInTheDocument();
    });
    expect(screen.getByText('CI pipeline MCP client')).toBeInTheDocument();
    expect(screen.getByText('dev-team')).toBeInTheDocument();
    expect(screen.getByText('active')).toBeInTheDocument();
    expect(screen.getByText(/within 5 min/)).toBeInTheDocument();
    expect(screen.getByText('Create Krkn MCP client')).toBeInTheDocument();
  });

  it('shows the persistent MCP endpoint info alert when mcpEnabled', async () => {
    vi.mocked(mcpClientsApi.listMCPClients).mockResolvedValue(listResponse([]));

    render(<MCPClientsCard />);

    await waitFor(() => {
      expect(
        screen.getAllByText(/authenticate ONLY to the MCP endpoint/i).length
      ).toBeGreaterThan(0);
    });
    expect(screen.getByText(/cannot sign in to this console/i)).toBeInTheDocument();
  });

  it('shows a warning alert when mcpEnabled is false', async () => {
    vi.mocked(mcpClientsApi.listMCPClients).mockResolvedValue(listResponse([], false));

    render(<MCPClientsCard />);

    await waitFor(() => {
      expect(
        screen.getAllByText(/MCP endpoint is disabled on this operator/i).length
      ).toBeGreaterThan(0);
    });
  });

  it('shows an empty state with a create action when no MCP clients exist', async () => {
    vi.mocked(mcpClientsApi.listMCPClients).mockResolvedValue(listResponse([]));

    render(<MCPClientsCard />);

    await waitFor(() => {
      expect(screen.getByText('No Krkn MCP clients yet')).toBeInTheDocument();
    });
    expect(screen.getAllByText('Create Krkn MCP client').length).toBeGreaterThan(0);
  });

  it('shows an error state with retry and recovers', async () => {
    vi.mocked(mcpClientsApi.listMCPClients)
      .mockRejectedValueOnce(apiError(500, 'boom'))
      .mockResolvedValueOnce(listResponse([baseMCPClient()]));

    render(<MCPClientsCard />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load Krkn MCP clients')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.getByText('ci-runner')).toBeInTheDocument();
    });
  });

  it('shows the unsupported (404) empty state without retry', async () => {
    vi.mocked(mcpClientsApi.listMCPClients).mockRejectedValue(apiError(404, 'not found'));

    render(<MCPClientsCard />);

    await waitFor(() => {
      expect(
        screen.getByText(/Krkn MCP clients are not supported by this operator version/i)
      ).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  });

  describe('kebab actions per token state', () => {
    const openKebab = async (mcpClientName: string) => {
      await userEvent.click(screen.getByRole('button', { name: `Krkn MCP client actions for ${mcpClientName}` }));
    };

    it('shows Issue token (enabled) and hides Revoke/Rotate when the MCP client has no token', async () => {
      vi.mocked(mcpClientsApi.listMCPClients).mockResolvedValue(
        listResponse([baseMCPClient({ tokenId: '', tokenExpiresAt: undefined })])
      );

      render(<MCPClientsCard />);
      await waitFor(() => expect(screen.getByText('ci-runner')).toBeInTheDocument());

      await openKebab('ci-runner');

      const issueItem = screen.getByText('Issue token').closest('button');
      expect(issueItem).not.toBeNull();
      expect(issueItem).toBeEnabled();
      expect(screen.queryByText('Revoke token')).not.toBeInTheDocument();
      expect(screen.queryByText('Rotate token')).not.toBeInTheDocument();
    });

    it('shows Rotate token for an active token and hides Issue', async () => {
      vi.mocked(mcpClientsApi.listMCPClients).mockResolvedValue(listResponse([baseMCPClient()]));

      render(<MCPClientsCard />);
      await waitFor(() => expect(screen.getByText('ci-runner')).toBeInTheDocument());

      await openKebab('ci-runner');

      expect(screen.getByText('Rotate token')).toBeInTheDocument();
      expect(screen.queryByText('Issue token')).not.toBeInTheDocument();
      expect(screen.getByText('Revoke token')).toBeInTheDocument();
    });

    it('shows Issue token as a disabled item with tooltip when the MCP client is disabled', async () => {
      vi.mocked(mcpClientsApi.listMCPClients).mockResolvedValue(
        listResponse([baseMCPClient({ disabled: true })])
      );

      render(<MCPClientsCard />);
      await waitFor(() => expect(screen.getByText('ci-runner')).toBeInTheDocument());

      await openKebab('ci-runner');

      const issueItem = screen.getByText('Issue token').closest('button');
      expect(issueItem).not.toBeNull();
      expect(issueItem).toBeDisabled();
      expect(screen.getByText('Revoke token')).toBeInTheDocument();
      expect(screen.queryByText('Rotate token')).not.toBeInTheDocument();
      expect(screen.getByText('Enable')).toBeInTheDocument();
    });

    it('shows Revoke when the MCP client has a token, hidden without one', async () => {
      vi.mocked(mcpClientsApi.listMCPClients).mockResolvedValue(
        listResponse([
          baseMCPClient({ name: 'with-token' }),
          baseMCPClient({ name: 'no-token', tokenId: '', tokenExpiresAt: undefined }),
        ])
      );

      render(<MCPClientsCard />);
      await waitFor(() => expect(screen.getByText('with-token')).toBeInTheDocument());

      await openKebab('with-token');
      expect(screen.getByText('Revoke token')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Krkn MCP client actions for with-token' }));

      await openKebab('no-token');
      expect(screen.queryByText('Revoke token')).not.toBeInTheDocument();
    });
  });

  describe('issue token flow', () => {
    beforeEach(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: vi.fn().mockResolvedValue(undefined) },
      });
    });

    it('opens the token reveal modal and never leaks the token to storage or toasts', async () => {
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
      vi.mocked(mcpClientsApi.listMCPClients).mockResolvedValue(
        listResponse([baseMCPClient({ tokenId: '', tokenExpiresAt: undefined })])
      );
      vi.mocked(mcpClientsApi.issueMCPClientToken).mockResolvedValue({
        token: TOKEN,
        tokenId: 'tid-1',
        expiresAt: isoFromNow(90),
        message: 'issued',
      });

      render(<MCPClientsCard />);
      await waitFor(() => expect(screen.getByText('ci-runner')).toBeInTheDocument());

      await userEvent.click(screen.getByRole('button', { name: 'Krkn MCP client actions for ci-runner' }));
      await userEvent.click(screen.getByText('Issue token'));

      await waitFor(() => {
        expect(screen.getByLabelText('Krkn MCP token')).toBeInTheDocument();
      });
      expect((screen.getByLabelText('Krkn MCP token') as HTMLInputElement).value).toBe(TOKEN);

      // Success toast must never contain the token value
      expect(mockShowSuccess).toHaveBeenCalled();
      for (const call of mockShowSuccess.mock.calls) {
        expect(call.join(' ')).not.toContain(TOKEN);
      }
      // Token must never be written to web storage
      for (const call of setItemSpy.mock.calls) {
        expect(call.join(' ')).not.toContain(TOKEN);
      }
      setItemSpy.mockRestore();
    });

    it('maps action errors (403) to a friendly message', async () => {
      vi.mocked(mcpClientsApi.listMCPClients).mockResolvedValue(
        listResponse([baseMCPClient({ tokenId: '', tokenExpiresAt: undefined })])
      );
      vi.mocked(mcpClientsApi.issueMCPClientToken).mockRejectedValue(
        apiError(403, 'forbidden')
      );

      render(<MCPClientsCard />);
      await waitFor(() => expect(screen.getByText('ci-runner')).toBeInTheDocument());

      await userEvent.click(screen.getByRole('button', { name: 'Krkn MCP client actions for ci-runner' }));
      await userEvent.click(screen.getByText('Issue token'));

      await waitFor(() => {
        expect(mockShowError).toHaveBeenCalledWith('Failed to issue token', 'Admin privileges required');
      });
    });
  });

  describe('confirm modal actions', () => {
    it('requires typing the MCP client name for delete', async () => {
      vi.mocked(mcpClientsApi.listMCPClients).mockResolvedValue(listResponse([baseMCPClient()]));

      render(<MCPClientsCard />);
      await waitFor(() => expect(screen.getByText('ci-runner')).toBeInTheDocument());

      await userEvent.click(screen.getByRole('button', { name: 'Krkn MCP client actions for ci-runner' }));
      await userEvent.click(screen.getByText('Delete'));

      const confirmButton = screen.getByRole('button', { name: 'Delete Krkn MCP client' });
      expect(confirmButton).toBeDisabled();

      await userEvent.type(screen.getByLabelText(/Type the Krkn MCP client name/i), 'ci-runner');
      expect(confirmButton).toBeEnabled();
    });

    it('revokes a token after confirmation and shows an inline 404 error with refetch', async () => {
      vi.mocked(mcpClientsApi.listMCPClients)
        .mockResolvedValueOnce(listResponse([baseMCPClient()]))
        .mockResolvedValueOnce(listResponse([]));
      vi.mocked(mcpClientsApi.revokeMCPClientToken).mockRejectedValueOnce(
        apiError(404, 'gone')
      );

      render(<MCPClientsCard />);
      await waitFor(() => expect(screen.getByText('ci-runner')).toBeInTheDocument());

      await userEvent.click(screen.getByRole('button', { name: 'Krkn MCP client actions for ci-runner' }));
      await userEvent.click(screen.getByText('Revoke token'));
      await userEvent.click(screen.getByRole('button', { name: 'Revoke token' }));

      await waitFor(() => {
        expect(screen.getByText('Krkn MCP client no longer exists')).toBeInTheDocument();
      });
      // 404 triggers a refetch of the MCP client list
      await waitFor(() => {
        expect(mcpClientsApi.listMCPClients).toHaveBeenCalledTimes(2);
      });
    });
  });
});
