/**
 * MCP clients API client for krkn-operator-console
 *
 * Manages MCP clients: admin-created service accounts that authenticate to the
 * MCP server with long-lived tokens. MCP clients belong to groups and inherit the
 * group's cluster permissions.
 *
 * **Base URL:** `/api/v1`
 *
 * **Authentication:** Required (human admin JWT Bearer token in Authorization header)
 *
 * **Authorization:** All endpoints are admin only.
 *
 * **Error Handling:**
 * All methods throw ApiError on failure:
 * - 400 Bad Request: Validation error (invalid name/group/body)
 * - 401 Unauthorized: Invalid or expired token
 * - 403 Forbidden: Insufficient permissions (not admin)
 * - 404 Not Found: MCP client not found (or route absent on old operators)
 * - 409 Conflict: MCP client already exists / token conflict
 * - 500 Internal Server Error: Server error
 *
 * **Security:** Token values returned by issueMCPClientToken are shown to the admin
 * exactly once and must never be logged or persisted.
 */

import { config } from '../config';
import { BaseApiClient } from '../utils/apiClient';
import type {
  CreateMCPClientRequest,
  IssueMCPClientTokenResponse,
  ListMCPClientsResponse,
  MCPClientDetails,
  UpdateMCPClientRequest,
} from '../types/api';

const API_BASE = config.apiBaseUrl;

class MCPClientsApi extends BaseApiClient {
  constructor() {
    super(API_BASE);
  }

  /**
   * GET /api/v1/mcp-clients
   * List all MCP clients (sorted by name by the backend)
   *
   * @returns Promise resolving to the MCP clients list, total count, and whether
   *          the MCP feature is enabled on the operator
   * @throws {ApiError} 403 if not an admin, 404 on old operators, 500 on server error
   *
   * @example
   * ```typescript
   * const { mcpClients, total, mcpEnabled } = await mcpClientsApi.listMCPClients();
   * ```
   */
  async listMCPClients(): Promise<ListMCPClientsResponse> {
    return this.fetchJson<ListMCPClientsResponse>('/mcp-clients');
  }

  /**
   * GET /api/v1/mcp-clients/{name}
   * Get a single MCP client by name
   *
   * @param name - MCP client name (URL-encoded automatically)
   * @returns Promise resolving to the MCP client's details
   * @throws {ApiError} 404 if the MCP client is not found
   *
   * @example
   * ```typescript
   * const MCP client = await mcpClientsApi.getMCPClient('ci-runner');
   * ```
   */
  async getMCPClient(name: string): Promise<MCPClientDetails> {
    return this.fetchJson<MCPClientDetails>(`/mcp-clients/${encodeURIComponent(name)}`);
  }

  /**
   * POST /api/v1/mcp-clients
   * Create a new MCP client
   *
   * The backend uses a strict JSON decoder: unknown fields are rejected.
   *
   * @param req - Creation request (name required; description and groups optional)
   * @returns Promise resolving to the created MCP client
   * @throws {ApiError} 400 invalid name/group/body, 409 if MCP client already exists
   *
   * @example
   * ```typescript
   * const MCP client = await mcpClientsApi.createMCPClient({
   *   name: 'ci-runner',
   *   description: 'CI pipeline MCP client',
   *   groups: ['dev-team'],
   * });
   * ```
   */
  async createMCPClient(req: CreateMCPClientRequest): Promise<MCPClientDetails> {
    return this.fetchJson<MCPClientDetails>('/mcp-clients', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  /**
   * PATCH /api/v1/mcp-clients/{name}
   * Partially update an MCP client
   *
   * Only the provided keys are sent. `name` and `tokenId` are immutable and
   * must never be included (the backend's strict decoder rejects them).
   * A provided `groups` array REPLACES all group labels; `[]` clears them.
   *
   * @param name - MCP client name (URL-encoded automatically)
   * @param req - Partial update (description, disabled, and/or groups)
   * @returns Promise resolving to the updated MCP client
   * @throws {ApiError} 400 invalid body, 404 if the MCP client is not found, 409 on conflict
   *
   * @example
   * ```typescript
   * await mcpClientsApi.updateMCPClient('ci-runner', { description: 'Updated' });
   * ```
   */
  async updateMCPClient(name: string, req: UpdateMCPClientRequest): Promise<MCPClientDetails> {
    // Build body with only the keys actually provided — never send name/tokenId
    const body: UpdateMCPClientRequest = {};
    if (req.description !== undefined) body.description = req.description;
    if (req.disabled !== undefined) body.disabled = req.disabled;
    if (req.groups !== undefined) body.groups = req.groups;

    return this.fetchJson<MCPClientDetails>(`/mcp-clients/${encodeURIComponent(name)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  /**
   * Enable or disable an MCP client
   *
   * Convenience wrapper around updateMCPClient for the `disabled` flag.
   * Disabled MCP clients cannot authenticate and cannot be issued new tokens.
   *
   * @param name - MCP client name (URL-encoded automatically)
   * @param disabled - true to disable, false to enable
   * @returns Promise resolving to the updated MCP client
   * @throws {ApiError} 404 if the MCP client is not found, 409 on conflict
   *
   * @example
   * ```typescript
   * await mcpClientsApi.setMCPClientDisabled('ci-runner', true);
   * ```
   */
  async setMCPClientDisabled(name: string, disabled: boolean): Promise<MCPClientDetails> {
    return this.updateMCPClient(name, { disabled });
  }

  /**
   * Replace an MCP client's group labels
   *
   * The provided array REPLACES all existing group labels; pass `[]` to clear.
   *
   * @param name - MCP client name (URL-encoded automatically)
   * @param groups - Complete new list of group labels
   * @returns Promise resolving to the updated MCP client
   * @throws {ApiError} 400 if a group does not exist, 404 if the MCP client is not found, 409 on conflict
   *
   * @example
   * ```typescript
   * await mcpClientsApi.setMCPClientGroups('ci-runner', ['dev-team', 'qa-team']);
   * ```
   */
  async setMCPClientGroups(name: string, groups: string[]): Promise<MCPClientDetails> {
    return this.updateMCPClient(name, { groups });
  }

  /**
   * DELETE /api/v1/mcp-clients/{name}
   * Permanently delete an MCP client
   *
   * Returns 204 with an empty body — resolved as void via fetchNoContent.
   *
   * @param name - MCP client name (URL-encoded automatically)
   * @returns Promise that resolves when deletion completes
   * @throws {ApiError} 404 if the MCP client is not found
   *
   * @example
   * ```typescript
   * await mcpClientsApi.deleteMCPClient('ci-runner');
   * ```
   */
  async deleteMCPClient(name: string): Promise<void> {
    return this.fetchNoContent(`/mcp-clients/${encodeURIComponent(name)}`, {
      method: 'DELETE',
    });
  }

  /**
   * POST /api/v1/mcp-clients/{name}/token
   * Issue (or re-issue) an MCP client token
   *
   * The token value is returned exactly once and must be displayed to the
   * admin immediately; it is never retrievable again. Never log the response.
   *
   * @param name - MCP client name (URL-encoded automatically)
   * @returns Promise resolving to the one-time token, its id, and expiry
   * @throws {ApiError} 404 if the MCP client is not found, 409 if MCP client is disabled, 500 on server error
   *
   * @example
   * ```typescript
   * const { token, expiresAt } = await mcpClientsApi.issueMCPClientToken('ci-runner');
   * // show token to the admin — it will not be shown again
   * ```
   */
  async issueMCPClientToken(name: string): Promise<IssueMCPClientTokenResponse> {
    return this.fetchJson<IssueMCPClientTokenResponse>(`/mcp-clients/${encodeURIComponent(name)}/token`, {
      method: 'POST',
    });
  }

  /**
   * DELETE /api/v1/mcp-clients/{name}/token
   * Revoke an MCP client's token
   *
   * Returns 204 with an empty body — resolved as void via fetchNoContent.
   * Idempotent on the backend.
   *
   * @param name - MCP client name (URL-encoded automatically)
   * @returns Promise that resolves when revocation completes
   * @throws {ApiError} 404 if the MCP client is not found
   *
   * @example
   * ```typescript
   * await mcpClientsApi.revokeMCPClientToken('ci-runner');
   * ```
   */
  async revokeMCPClientToken(name: string): Promise<void> {
    return this.fetchNoContent(`/mcp-clients/${encodeURIComponent(name)}/token`, {
      method: 'DELETE',
    });
  }
}

// Export singleton instance
export const mcpClientsApi = new MCPClientsApi();
