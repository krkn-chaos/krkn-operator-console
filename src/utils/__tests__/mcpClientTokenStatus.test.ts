import { describe, it, expect } from 'vitest';
import { deriveMCPClientTokenState, formatExpiry } from '../mcpClientTokenStatus';
import type { MCPClientDetails } from '../../types/api';

function makeMCPClient(overrides: Partial<MCPClientDetails> = {}): MCPClientDetails {
  return {
    name: 'ci-runner',
    description: 'CI MCP client',
    disabled: false,
    groups: [],
    tokenId: 'tok-123',
    createdAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('deriveMCPClientTokenState', () => {
  const now = new Date('2026-11-11T00:00:00Z');

  it.each([
    {
      name: 'disabled MCP client with token (disabled wins)',
      mcpClient: makeMCPClient({ disabled: true, tokenId: 'tok-1', tokenExpiresAt: '2027-01-01T00:00:00Z' }),
      expected: 'disabled',
    },
    {
      name: 'disabled MCP client without token',
      mcpClient: makeMCPClient({ disabled: true, tokenId: '' }),
      expected: 'disabled',
    },
    {
      name: 'no token (tokenId empty)',
      mcpClient: makeMCPClient({ tokenId: '' }),
      expected: 'none',
    },
    {
      name: 'expired at exactly tokenExpiresAt (now >= expiry)',
      mcpClient: makeMCPClient({ tokenExpiresAt: '2026-11-11T00:00:00Z' }),
      expected: 'expired',
    },
    {
      name: 'expired well before now',
      mcpClient: makeMCPClient({ tokenExpiresAt: '2026-11-01T00:00:00Z' }),
      expected: 'expired',
    },
    {
      name: 'expiring at 13 days remaining (inside window)',
      mcpClient: makeMCPClient({ tokenExpiresAt: '2026-11-24T00:00:00Z' }),
      expected: 'expiring',
    },
    {
      name: 'active at exactly 14 days remaining (boundary, outside window)',
      mcpClient: makeMCPClient({ tokenExpiresAt: '2026-11-25T00:00:00Z' }),
      expected: 'active',
    },
    {
      name: 'active with far-future expiry',
      mcpClient: makeMCPClient({ tokenExpiresAt: '2027-06-01T00:00:00Z' }),
      expected: 'active',
    },
    {
      name: 'active when token has no expiry timestamp',
      mcpClient: makeMCPClient({ tokenExpiresAt: undefined }),
      expected: 'active',
    },
  ])('should return $expected when $name', ({ mcpClient, expected }) => {
    expect(deriveMCPClientTokenState(mcpClient, now)).toBe(expected);
  });
});

describe('formatExpiry', () => {
  const now = new Date('2026-11-11T00:00:00Z');

  it.each([
    {
      name: '5 days in the future',
      expiresAt: '2026-11-16T00:00:00Z',
      expected: 'in 5 days',
    },
    {
      name: '13 days (warning window)',
      expiresAt: '2026-11-24T00:00:00Z',
      expected: 'in 13 days',
    },
    {
      name: 'exactly 1 day',
      expiresAt: '2026-11-12T00:00:00Z',
      expected: 'in 1 day',
    },
    {
      name: 'a few hours',
      expiresAt: '2026-11-11T03:00:00Z',
      expected: 'in 3 hours',
    },
    {
      name: 'already expired 2 days ago',
      expiresAt: '2026-11-09T00:00:00Z',
      expected: 'expired 2 days ago',
    },
  ])('should format $name as "$expected"', ({ expiresAt, expected }) => {
    expect(formatExpiry(expiresAt, now)).toBe(expected);
  });

  it('should return minutes for sub-hour differences', () => {
    const expiresAt = new Date(now.getTime() + 30 * 60 * 1000).toISOString();
    expect(formatExpiry(expiresAt, now)).toBe('in 30 minutes');
  });
});
