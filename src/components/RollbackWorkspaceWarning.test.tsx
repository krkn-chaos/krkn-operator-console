import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { RollbackWorkspaceWarning } from './RollbackWorkspaceWarning';

const roleState = vi.hoisted(() => ({ isAdmin: true }));
vi.mock('../hooks/useRole', () => ({ useRole: () => ({ isAdmin: roleState.isAdmin }) }));

describe('RollbackWorkspaceWarning', () => {
  beforeEach(() => {
    roleState.isAdmin = true;
  });

  it('links admins to the settings workspaces tab in a new tab', () => {
    render(
      <MemoryRouter>
        <RollbackWorkspaceWarning rollbackEnabled />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: /Settings/ });
    expect(link).toHaveAttribute('href', '/app?page=settings&tab=workspaces');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('tells non-admins to ask an administrator instead of linking', () => {
    roleState.isAdmin = false;
    render(
      <MemoryRouter>
        <RollbackWorkspaceWarning rollbackEnabled />
      </MemoryRouter>,
    );

    // The Workspaces tab is admin-only, so a non-admin gets no link.
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText(/Ask an administrator to create a workspace/)).toBeInTheDocument();
  });

  it('is hidden when a workspace is selected', () => {
    render(
      <MemoryRouter>
        <RollbackWorkspaceWarning rollbackEnabled workspace={{ name: 'shared' }} />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('is hidden when rollback is disabled', () => {
    render(
      <MemoryRouter>
        <RollbackWorkspaceWarning />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
