import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { Settings } from './Settings';

const roleState = vi.hoisted(() => ({ isAdmin: true }));

vi.mock('../context/AppContext', () => ({
  useAppContext: () => ({
    state: { providers: [], providerConfigStatus: 'idle' },
    dispatch: vi.fn(),
  }),
}));
vi.mock('../hooks/useRole', () => ({ useRole: () => ({ isAdmin: roleState.isAdmin }) }));
vi.mock('../hooks/useProviderConfigPoller', () => ({ useProviderConfigPoller: () => {} }));
vi.mock('../hooks/useNotifications', () => ({
  useNotifications: () => ({ showSuccess: vi.fn(), showError: vi.fn() }),
}));
vi.mock('../services/providersApi', () => ({
  providersApi: { listProviders: vi.fn().mockResolvedValue([]) },
}));
vi.mock('./TargetsList', () => ({ TargetsList: () => <div>Targets content</div> }));
vi.mock('./UserManagement', () => ({ UserManagement: () => <div>Users content</div> }));
vi.mock('./RegistriesCard', () => ({ RegistriesCard: () => <div>Registries content</div> }));
vi.mock('./SignatureVerificationSettings', () => ({ SignatureVerificationSettings: () => <div>Signature content</div> }));
vi.mock('./ElasticsearchConfigsCard', () => ({ ElasticsearchConfigsCard: () => <div>Elasticsearch content</div> }));
vi.mock('./CloudCredentialsCard', () => ({ CloudCredentialsCard: () => <div>Credentials content</div> }));
vi.mock('./ProviderConfigTab', () => ({ ProviderConfigTab: () => <div>Provider content</div> }));
vi.mock('./WorkspacesCard', () => ({ WorkspacesCard: () => <div>Workspaces content</div> }));
vi.mock('./BackupRestoreCard', () => ({ BackupRestoreCard: () => <div>Backup content</div> }));
vi.mock('./VisualizeInstallCard', () => ({ VisualizeInstallCard: () => <div>Visualize content</div> }));

describe('Settings tabs', () => {
  beforeEach(() => {
    roleState.isAdmin = true;
  });

  it('renders the krkn-visualize tab for admins', () => {
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    expect(screen.getByRole('tab', { name: 'krkn-visualize' })).toBeInTheDocument();
  });

  it('selects Workspaces and Backup & Restore independently', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    const workspacesTab = screen.getByRole('tab', { name: 'Workspaces' });
    const backupTab = screen.getByRole('tab', { name: 'Backup & Restore' });

    await user.click(workspacesTab);
    expect(workspacesTab).toHaveAttribute('aria-selected', 'true');
    expect(backupTab).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByText('Workspaces content')).toBeVisible();
    const inactiveBackupContent = screen.queryByText('Backup content');
    if (inactiveBackupContent) expect(inactiveBackupContent).not.toBeVisible();

    await user.click(backupTab);
    expect(workspacesTab).toHaveAttribute('aria-selected', 'false');
    expect(backupTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Backup content')).toBeVisible();
    const inactiveWorkspaceContent = screen.queryByText('Workspaces content');
    if (inactiveWorkspaceContent) expect(inactiveWorkspaceContent).not.toBeVisible();
  });

  it('opens on the tab named by the ?tab= query parameter', () => {
    render(
      <MemoryRouter initialEntries={['/app?page=settings&tab=workspaces']}>
        <Settings />
      </MemoryRouter>,
    );

    expect(screen.getByRole('tab', { name: 'Workspaces' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Workspaces content')).toBeVisible();
  });

  it('defaults to the first tab for an unknown ?tab= value', () => {
    render(
      <MemoryRouter initialEntries={['/app?page=settings&tab=does-not-exist']}>
        <Settings />
      </MemoryRouter>,
    );

    expect(screen.getByRole('tab', { name: 'Cluster Targets' })).toHaveAttribute('aria-selected', 'true');
  });

  it('does not select an admin-only tab from the URL for non-admins', () => {
    roleState.isAdmin = false;
    render(
      <MemoryRouter initialEntries={['/app?page=settings&tab=workspaces']}>
        <Settings />
      </MemoryRouter>,
    );

    // The Workspaces tab is not rendered for non-admins; Users & Groups is
    // their first available tab.
    expect(screen.queryByRole('tab', { name: 'Workspaces' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Users & Groups' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Users content')).toBeVisible();
  });
});
