import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { MCPClientDetails, ListMCPClientsResponse, IssueMCPClientTokenResponse } from '../../types/api';

// Mock BaseApiClient's fetchJson / fetchNoContent methods - must be declared before mock
const mockFetchJson = vi.fn();
const mockFetchNoContent = vi.fn();

vi.mock('../../utils/apiClient', () => {
  return {
    BaseApiClient: class {
      protected baseUrl: string;
      constructor(baseUrl: string) {
        this.baseUrl = baseUrl;
      }
      protected fetchJson(...args: unknown[]) {
        return mockFetchJson(...args);
      }
      protected fetchNoContent(...args: unknown[]) {
        return mockFetchNoContent(...args);
      }
    },
  };
});

// Import after mocking
const { mcpClientsApi } = await import('../mcpClientsApi');

const baseMCPClient: MCPClientDetails = {
  name: 'ci-runner',
  description: 'CI pipeline MCP client',
  disabled: false,
  groups: ['dev-team'],
  tokenId: 'tok-123',
  createdAt: '2026-11-01T00:00:00Z',
};

describe('mcpClientsApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listMCPClients', () => {
    it('should GET /mcp-clients and return the full response', async () => {
      const mockResponse: ListMCPClientsResponse = {
        mcpClients: [baseMCPClient],
        total: 1,
        mcpEnabled: true,
      };
      mockFetchJson.mockResolvedValue(mockResponse);

      const result = await mcpClientsApi.listMCPClients();

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients');
      expect(result).toEqual(mockResponse);
    });

    it('should reject with ApiError status and server message on 403', async () => {
      const err = new Error('Admin access required') as Error & { status: number };
      err.status = 403;
      mockFetchJson.mockRejectedValue(err);

      await expect(mcpClientsApi.listMCPClients()).rejects.toMatchObject({
        status: 403,
        message: 'Admin access required',
      });
    });

    it('should reject on 500 server error', async () => {
      const err = new Error('Internal server error') as Error & { status: number };
      err.status = 500;
      mockFetchJson.mockRejectedValue(err);

      await expect(mcpClientsApi.listMCPClients()).rejects.toMatchObject({ status: 500 });
    });
  });

  describe('getMCPClient', () => {
    it('should GET /mcp-clients/{name}', async () => {
      mockFetchJson.mockResolvedValue(baseMCPClient);

      const result = await mcpClientsApi.getMCPClient('ci-runner');

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients/ci-runner');
      expect(result).toEqual(baseMCPClient);
    });

    it('should URL-encode the MCP client name', async () => {
      mockFetchJson.mockResolvedValue(baseMCPClient);

      await mcpClientsApi.getMCPClient('ci runner+1');

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients/ci%20runner%2B1');
    });

    it('should reject with 404 when MCP client not found', async () => {
      const err = new Error('MCP client not found') as Error & { status: number };
      err.status = 404;
      mockFetchJson.mockRejectedValue(err);

      await expect(mcpClientsApi.getMCPClient('nope')).rejects.toMatchObject({
        status: 404,
        message: 'MCP client not found',
      });
    });
  });

  describe('createMCPClient', () => {
    it('should POST /mcp-clients with the request body', async () => {
      mockFetchJson.mockResolvedValue(baseMCPClient);

      const result = await mcpClientsApi.createMCPClient({
        name: 'ci-runner',
        description: 'CI pipeline MCP client',
        groups: ['dev-team'],
      });

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients', {
        method: 'POST',
        body: JSON.stringify({
          name: 'ci-runner',
          description: 'CI pipeline MCP client',
          groups: ['dev-team'],
        }),
      });
      expect(result).toEqual(baseMCPClient);
    });

    it('should reject with 409 when MCP client already exists', async () => {
      const err = new Error('MCP client already exists') as Error & { status: number };
      err.status = 409;
      mockFetchJson.mockRejectedValue(err);

      await expect(mcpClientsApi.createMCPClient({ name: 'ci-runner' })).rejects.toMatchObject({
        status: 409,
        message: 'MCP client already exists',
      });
    });

    it('should reject with 400 on invalid body', async () => {
      const err = new Error('Invalid MCP client name') as Error & { status: number };
      err.status = 400;
      mockFetchJson.mockRejectedValue(err);

      await expect(mcpClientsApi.createMCPClient({ name: '' })).rejects.toMatchObject({ status: 400 });
    });
  });

  describe('updateMCPClient', () => {
    it('should PATCH /mcp-clients/{name} with only the provided keys', async () => {
      mockFetchJson.mockResolvedValue(baseMCPClient);

      await mcpClientsApi.updateMCPClient('ci-runner', { description: 'New description' });

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients/ci-runner', {
        method: 'PATCH',
        body: JSON.stringify({ description: 'New description' }),
      });
    });

    it('should send only disabled when only disabled is provided', async () => {
      mockFetchJson.mockResolvedValue(baseMCPClient);

      await mcpClientsApi.updateMCPClient('ci-runner', { disabled: true });

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients/ci-runner', {
        method: 'PATCH',
        body: JSON.stringify({ disabled: true }),
      });
    });

    it('should send only groups when only groups is provided ([] clears)', async () => {
      mockFetchJson.mockResolvedValue(baseMCPClient);

      await mcpClientsApi.updateMCPClient('ci-runner', { groups: [] });

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients/ci-runner', {
        method: 'PATCH',
        body: JSON.stringify({ groups: [] }),
      });
    });

    it('should send all provided keys together', async () => {
      mockFetchJson.mockResolvedValue(baseMCPClient);

      await mcpClientsApi.updateMCPClient('ci-runner', {
        description: 'x',
        disabled: true,
        groups: ['a', 'b'],
      });

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients/ci-runner', {
        method: 'PATCH',
        body: JSON.stringify({ description: 'x', disabled: true, groups: ['a', 'b'] }),
      });
    });

    it('should URL-encode the MCP client name', async () => {
      mockFetchJson.mockResolvedValue(baseMCPClient);

      await mcpClientsApi.updateMCPClient('ci runner', { disabled: false });

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients/ci%20runner', {
        method: 'PATCH',
        body: JSON.stringify({ disabled: false }),
      });
    });

    it('should reject with 404 when MCP client not found', async () => {
      const err = new Error('MCP client not found') as Error & { status: number };
      err.status = 404;
      mockFetchJson.mockRejectedValue(err);

      await expect(mcpClientsApi.updateMCPClient('nope', { disabled: true })).rejects.toMatchObject({
        status: 404,
      });
    });

    it('should reject with 409 on conflict', async () => {
      const err = new Error('Conflict') as Error & { status: number };
      err.status = 409;
      mockFetchJson.mockRejectedValue(err);

      await expect(mcpClientsApi.updateMCPClient('ci-runner', { groups: ['x'] })).rejects.toMatchObject({
        status: 409,
      });
    });
  });

  describe('setMCPClientDisabled', () => {
    it('should PATCH only the disabled flag', async () => {
      mockFetchJson.mockResolvedValue({ ...baseMCPClient, disabled: true });

      const result = await mcpClientsApi.setMCPClientDisabled('ci-runner', true);

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients/ci-runner', {
        method: 'PATCH',
        body: JSON.stringify({ disabled: true }),
      });
      expect(result.disabled).toBe(true);
    });
  });

  describe('setMCPClientGroups', () => {
    it('should PATCH only the groups array', async () => {
      mockFetchJson.mockResolvedValue(baseMCPClient);

      await mcpClientsApi.setMCPClientGroups('ci-runner', ['qa-team']);

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients/ci-runner', {
        method: 'PATCH',
        body: JSON.stringify({ groups: ['qa-team'] }),
      });
    });
  });

  describe('deleteMCPClient', () => {
    it('should DELETE /mcp-clients/{name} via fetchNoContent and resolve void on 204', async () => {
      mockFetchNoContent.mockResolvedValue(undefined);

      await expect(mcpClientsApi.deleteMCPClient('ci-runner')).resolves.toBeUndefined();

      expect(mockFetchNoContent).toHaveBeenCalledWith('/mcp-clients/ci-runner', {
        method: 'DELETE',
      });
      expect(mockFetchJson).not.toHaveBeenCalled();
    });

    it('should URL-encode the MCP client name', async () => {
      mockFetchNoContent.mockResolvedValue(undefined);

      await mcpClientsApi.deleteMCPClient('ci runner+1');

      expect(mockFetchNoContent).toHaveBeenCalledWith('/mcp-clients/ci%20runner%2B1', {
        method: 'DELETE',
      });
    });

    it('should reject with 404 when MCP client not found', async () => {
      const err = new Error('MCP client not found') as Error & { status: number };
      err.status = 404;
      mockFetchNoContent.mockRejectedValue(err);

      await expect(mcpClientsApi.deleteMCPClient('nope')).rejects.toMatchObject({ status: 404 });
    });
  });

  describe('issueMCPClientToken', () => {
    it('should POST /mcp-clients/{name}/token with no body', async () => {
      const mockResponse: IssueMCPClientTokenResponse = {
        token: 'krkn_mcpclient_demo.PREVIEW-NOT-A-REAL-TOKEN',
        tokenId: 'tok-456',
        expiresAt: '2027-01-01T00:00:00Z',
        message: 'Token issued — save it now, it will not be shown again',
      };
      mockFetchJson.mockResolvedValue(mockResponse);

      const result = await mcpClientsApi.issueMCPClientToken('ci-runner');

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients/ci-runner/token', {
        method: 'POST',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should URL-encode the MCP client name', async () => {
      mockFetchJson.mockResolvedValue({
        token: 't',
        tokenId: 't1',
        expiresAt: '2027-01-01T00:00:00Z',
        message: 'ok',
      });

      await mcpClientsApi.issueMCPClientToken('ci runner');

      expect(mockFetchJson).toHaveBeenCalledWith('/mcp-clients/ci%20runner/token', {
        method: 'POST',
      });
    });

    it('should reject with 409 when MCP client is disabled', async () => {
      const err = new Error('MCP client is disabled') as Error & { status: number };
      err.status = 409;
      mockFetchJson.mockRejectedValue(err);

      await expect(mcpClientsApi.issueMCPClientToken('ci-runner')).rejects.toMatchObject({
        status: 409,
        message: 'MCP client is disabled',
      });
    });

    it('should reject with 404 when MCP client not found', async () => {
      const err = new Error('MCP client not found') as Error & { status: number };
      err.status = 404;
      mockFetchJson.mockRejectedValue(err);

      await expect(mcpClientsApi.issueMCPClientToken('nope')).rejects.toMatchObject({ status: 404 });
    });
  });

  describe('revokeMCPClientToken', () => {
    it('should DELETE /mcp-clients/{name}/token via fetchNoContent and resolve void on 204', async () => {
      mockFetchNoContent.mockResolvedValue(undefined);

      await expect(mcpClientsApi.revokeMCPClientToken('ci-runner')).resolves.toBeUndefined();

      expect(mockFetchNoContent).toHaveBeenCalledWith('/mcp-clients/ci-runner/token', {
        method: 'DELETE',
      });
      expect(mockFetchJson).not.toHaveBeenCalled();
    });

    it('should URL-encode the MCP client name', async () => {
      mockFetchNoContent.mockResolvedValue(undefined);

      await mcpClientsApi.revokeMCPClientToken('ci runner');

      expect(mockFetchNoContent).toHaveBeenCalledWith('/mcp-clients/ci%20runner/token', {
        method: 'DELETE',
      });
    });

    it('should reject with 404 when MCP client not found', async () => {
      const err = new Error('MCP client not found') as Error & { status: number };
      err.status = 404;
      mockFetchNoContent.mockRejectedValue(err);

      await expect(mcpClientsApi.revokeMCPClientToken('nope')).rejects.toMatchObject({ status: 404 });
    });
  });
});
