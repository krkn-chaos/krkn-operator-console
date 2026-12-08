/**
 * MCP client token status helpers
 *
 * Derives a displayable state for an MCP client's MCP token and formats expiry
 * timestamps for humans. Used by the Krkn MCP clients admin UI.
 */

import type { MCPClientDetails } from '../types/api';

/**
 * Display state of an MCP client's token.
 *
 * - `disabled` — MCP client is disabled; token state is irrelevant until re-enabled
 * - `none` — MCP client has no token (tokenId is empty)
 * - `expired` — token expiry has passed (now >= tokenExpiresAt)
 * - `expiring` — token expires within the warning window (14 days)
 * - `active` — token valid with more than the warning window remaining
 */
export type MCPClientTokenState = 'active' | 'expiring' | 'expired' | 'none' | 'disabled';

/** Number of days before expiry at which a token is considered "expiring" */
const EXPIRING_WINDOW_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Derive the display state of an MCP client's token.
 *
 * Precedence: disabled → none → expired → expiring → active.
 * An MCP client with no expiry timestamp on its token is treated as active.
 *
 * @param mcpClient - MCP client details (uses disabled, tokenId, tokenExpiresAt)
 * @param now - Current time (injected for testability)
 * @returns The derived token state
 *
 * @example
 * ```typescript
 * const state = deriveMCPClientTokenState(mcpClient, new Date());
 * if (state === 'expiring' || state === 'expired') { /* warn admin *\/ }
 * ```
 */
export function deriveMCPClientTokenState(mcpClient: MCPClientDetails, now: Date): MCPClientTokenState {
  if (mcpClient.disabled) {
    return 'disabled';
  }
  if (!mcpClient.tokenId) {
    return 'none';
  }
  if (!mcpClient.tokenExpiresAt) {
    return 'active';
  }
  const expiresAt = new Date(mcpClient.tokenExpiresAt).getTime();
  if (Number.isNaN(expiresAt)) {
    return 'active';
  }
  if (now.getTime() >= expiresAt) {
    return 'expired';
  }
  if (expiresAt - now.getTime() < EXPIRING_WINDOW_DAYS * DAY_MS) {
    return 'expiring';
  }
  return 'active';
}

/**
 * Format a token expiry timestamp as a human-readable relative string.
 *
 * @param expiresAt - ISO timestamp of expiry
 * @param now - Current time (injected for testability)
 * @returns Human phrase like "in 5 days", "in 3 hours", "expired 2 days ago"
 *
 * @example
 * ```typescript
 * formatExpiry(mcpClient.tokenExpiresAt, new Date()); // "in 13 days"
 * ```
 */
export function formatExpiry(expiresAt: string, now: Date): string {
  const expiryMs = new Date(expiresAt).getTime();
  const diffMs = expiryMs - now.getTime();
  const past = diffMs < 0;
  const absMs = Math.abs(diffMs);

  const minutes = Math.round(absMs / (60 * 1000));
  const hours = Math.floor(absMs / (60 * 60 * 1000));
  const days = Math.floor(absMs / DAY_MS);

  let unit: string;
  if (days >= 1) {
    unit = days === 1 ? '1 day' : `${days} days`;
  } else if (hours >= 1) {
    unit = hours === 1 ? '1 hour' : `${hours} hours`;
  } else {
    unit = minutes <= 1 ? 'less than a minute' : `${minutes} minutes`;
  }

  return past ? `expired ${unit} ago` : `in ${unit}`;
}
