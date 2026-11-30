import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IdentityManagement } from '../IdentityManagement';

const mocks = vi.hoisted(() => ({
  providers: vi.fn(), groups: vi.fn(), users: vi.fn(), blocks: vi.fn(), createProvider: vi.fn(), updateProvider: vi.fn(), deleteProvider: vi.fn(), updateGroup: vi.fn(), listGroups: vi.fn(),
  showError: vi.fn(), showSuccess: vi.fn(),
}));

vi.mock('../../services/identityApi', () => ({ identityApi: {
  providers: mocks.providers, groups: mocks.groups, users: mocks.users, blocks: mocks.blocks, createProvider: mocks.createProvider, updateProvider: mocks.updateProvider,
  deleteProvider: mocks.deleteProvider,
} }));
vi.mock('../../services/groupsApi', () => ({ groupsApi: {
  listGroups: mocks.listGroups, updateGroup: mocks.updateGroup,
} }));
vi.mock('../../hooks', () => ({ useNotifications: () => ({ showError: mocks.showError, showSuccess: mocks.showSuccess }) }));

describe('IdentityManagement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.providers.mockResolvedValue([{ id: 'corp-keycloak', type: 'keycloak', groupDiscoveryMode: 'native', displayName: 'Corporate Keycloak', issuer: 'https://id.test/realms/corp', clientId: 'login', redirectUrl: 'https://console.test/api/v1/auth/oidc/corp-keycloak/callback', adminClientId: 'group-reader', enabled: true, source: 'secret', hasClientSecret: true, hasAdminClientSecret: true }]);
    mocks.groups.mockResolvedValue({ groups: [{ provider: 'corp-keycloak', id: 'remote-1', name: 'Ops', path: '/Ops', claimValue: '/Ops' }], nextFirst: 1, hasMore: false });
    mocks.listGroups.mockResolvedValue([{ id: 'user', name: 'User', clusterPermissions: {}, externalGroups: [] }]);
    mocks.users.mockResolvedValue({ users: [], total: 0, page: 1, limit: 10 });
    mocks.blocks.mockResolvedValue([]);
    mocks.updateGroup.mockResolvedValue({ name: 'User' });
    mocks.createProvider.mockResolvedValue({ id: 'dex-local' });
    mocks.updateProvider.mockResolvedValue({});
    mocks.deleteProvider.mockResolvedValue(undefined);
  });

  it('saves a remote mapping using the local group ID when its display name differs', async () => {
    let saved = false;
    mocks.listGroups.mockImplementation(async () => [
      { id: 'operators', name: 'Operators', clusterPermissions: {}, externalGroups: [] },
      { id: 'user', name: 'User', clusterPermissions: {}, externalGroups: saved
        ? [{ provider: 'corp-keycloak', group: '/Ops', groupId: 'remote-1' }] : [] },
    ]);
    mocks.updateGroup.mockImplementation(async () => { saved = true; return { name: 'User' }; });
    render(<IdentityManagement />);
    await waitFor(() => expect(mocks.providers).toHaveBeenCalled());
    await waitFor(() => expect(mocks.listGroups).toHaveBeenCalled());
    await waitFor(() => expect(mocks.groups).toHaveBeenCalled());
    await userEvent.click(screen.getByRole('tab', { name: 'Group mapping' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Map' }));
    const mappingDialog = screen.getByRole('dialog', { name: 'Map remote group' });
    expect(mocks.updateGroup).not.toHaveBeenCalled();
    expect(within(mappingDialog).getByRole('button', { name: 'Map group' })).toBeDisabled();
    await userEvent.selectOptions(within(mappingDialog).getByRole('combobox', { name: 'Local group' }), 'user');
    await userEvent.click(within(mappingDialog).getByRole('button', { name: 'Map group' }));
    await waitFor(() => expect(mocks.updateGroup).toHaveBeenCalledWith('user', {
      externalGroups: [{ provider: 'corp-keycloak', group: '/Ops', groupId: 'remote-1' }],
    }));
    await waitFor(() => expect(mocks.listGroups).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('Existing mappings')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Remove mapping /Ops from User' })).toBeInTheDocument();
    expect(screen.getByText('Provider group ID: remote-1')).toBeInTheDocument();
  });

  it('shows existing mappings for every local group under the selected provider', async () => {
    mocks.listGroups.mockResolvedValue([
      { id: 'user', name: 'User', clusterPermissions: {}, externalGroups: [{ provider: 'corp-keycloak', group: '/Ops' }] },
      { id: 'operators', name: 'Operators', clusterPermissions: {}, externalGroups: [{ provider: 'corp-keycloak', group: '/Engineering' }] },
    ]);
    render(<IdentityManagement />);
    await userEvent.click(screen.getByRole('tab', { name: 'Group mapping' }));
    expect(await screen.findByRole('button', { name: 'Remove mapping /Ops from User' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove mapping /Engineering from Operators' })).toBeInTheDocument();
    expect(screen.getAllByText('Provider group ID: not supplied (matched by exact claim value)')).toHaveLength(2);
    expect(screen.queryByRole('combobox', { name: 'Local group' })).not.toBeInTheDocument();
  });

  it('waits for an in-flight group mapping write before allowing provider deletion', async () => {
    let finishMapping!: () => void;
    mocks.updateGroup.mockImplementation(() => new Promise<void>(resolve => { finishMapping = resolve; }));
    render(<IdentityManagement />);
    await userEvent.click(screen.getByRole('tab', { name: 'Group mapping' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Map' }));
    const mappingDialog = screen.getByRole('dialog', { name: 'Map remote group' });
    await userEvent.selectOptions(within(mappingDialog).getByRole('combobox', { name: 'Local group' }), 'user');
    await userEvent.click(within(mappingDialog).getByRole('button', { name: 'Map group' }));
    await waitFor(() => expect(mocks.updateGroup).toHaveBeenCalled());

    const deleteButton = screen.getByRole('button', { name: 'Delete Corporate Keycloak', hidden: true });
    expect(deleteButton).toBeDisabled();
    finishMapping();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Map remote group' })).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('tab', { name: /Providers/ }));
    await waitFor(() => expect(deleteButton).toBeEnabled());
  });

  it('shows Add provider at the top right and asks for provider type first', async () => {
    render(<IdentityManagement />);
    const addButton = screen.getByRole('button', { name: 'Add provider' });
    expect(addButton).toHaveTextContent('Add provider');

    await userEvent.click(addButton);
    expect(screen.getByRole('dialog', { name: 'Add provider' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Issuer URL' })).not.toBeInTheDocument();

    await userEvent.selectOptions(within(screen.getByRole('dialog', { name: 'Add provider' })).getByRole('combobox'), 'keycloak');
    expect(screen.getByRole('textbox', { name: 'Issuer URL' })).toBeInTheDocument();
  });

  it('does not send Keycloak group-reader credentials when the new provider is Dex', async () => {
    render(<IdentityManagement />);
    await userEvent.click(screen.getByRole('button', { name: 'Add provider' }));
    const dialog = screen.getByRole('dialog', { name: 'Add provider' });
    await userEvent.selectOptions(within(dialog).getByRole('combobox', { name: 'Provider type' }), 'keycloak');
    await userEvent.selectOptions(within(dialog).getByRole('combobox', { name: 'Group mapping method' }), 'native');
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Admin client ID' }), 'reader');
    await userEvent.type(within(dialog).getByLabelText(/Admin client secret/), 'reader-secret');
    await userEvent.selectOptions(within(dialog).getByRole('combobox', { name: 'Provider type' }), 'dex');

    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Provider ID' }), 'dex-local');
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Display name' }), 'Local Dex');
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Issuer URL' }), 'https://dex.example/dex');
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Client ID' }), 'krkn-console');
    await userEvent.type(within(dialog).getByLabelText(/Client secret/), 'login-secret');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save provider' }));

    await waitFor(() => expect(mocks.createProvider).toHaveBeenCalledTimes(1));
    expect(mocks.createProvider.mock.calls[0][0]).not.toHaveProperty('adminClientId');
    expect(mocks.createProvider.mock.calls[0][0]).not.toHaveProperty('adminClientSecret');
    expect(mocks.createProvider.mock.calls[0][0]).toEqual(expect.objectContaining({
      type: 'dex', id: 'dex-local', groupDiscoveryMode: 'manual',
    }));
  });

  it('states whether TLS verification is skipped', async () => {
    render(<IdentityManagement />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Corporate Keycloak' }));

    const skipTLS = screen.getByLabelText('Skip TLS verification: Disabled');
    const caCertificate = screen.getByRole('textbox', { name: 'Additional trusted CA certificate (PEM)' });
    expect(caCertificate).not.toBeDisabled();
    expect(screen.getByLabelText('CA certificate input instructions')).toBeInTheDocument();

    await userEvent.click(skipTLS);
    expect(screen.getByRole('textbox', { name: 'Additional trusted CA certificate (PEM)' })).toBeDisabled();
  });

  it('uses Keycloak root offsets even when a page contains nested groups', async () => {
    mocks.groups.mockResolvedValueOnce({ groups: [
      { provider: 'corp-keycloak', id: 'root', name: 'Root', path: '/Root', claimValue: '/Root' },
      { provider: 'corp-keycloak', id: 'nested', name: 'Nested', path: '/Root/Nested', claimValue: '/Root/Nested' },
    ], nextFirst: 1, hasMore: true }).mockResolvedValueOnce({ groups: [
      { provider: 'corp-keycloak', id: 'next', name: 'Next', path: '/Next', claimValue: '/Next' },
    ], nextFirst: 2, hasMore: false });
    render(<IdentityManagement />);
    await userEvent.click(screen.getByRole('tab', { name: 'Group mapping' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Load more groups' }));

    await waitFor(() => expect(mocks.groups).toHaveBeenLastCalledWith('corp-keycloak', '', 1));
    expect(await screen.findByText('/Next')).toBeInTheDocument();
  });

  it('requests later account pages from the operator', async () => {
    mocks.users.mockImplementation(async (_provider: string, page: number) => ({
      users: [{ userId: page === 1 ? 'first' : 'later', name: page === 1 ? 'First' : 'Later', active: true }],
      total: 60, page, limit: 10,
    }));
    render(<IdentityManagement />);
    await userEvent.click(screen.getByRole('tab', { name: 'Accounts' }));
    expect(await screen.findByText('First')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /next page/i }));
    await waitFor(() => expect(mocks.users).toHaveBeenCalledWith('corp-keycloak', 2, 10));
    expect(await screen.findByText('Later')).toBeInTheDocument();
  });

  it('removes both service client credentials through the confirmation action', async () => {
    render(<IdentityManagement />);
    await waitFor(() => expect(mocks.providers).toHaveBeenCalled());
    await userEvent.click(screen.getByRole('button', { name: 'Edit Corporate Keycloak' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove group directory credentials' }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Remove group directory credentials?' })).getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(mocks.updateProvider).toHaveBeenCalledWith('corp-keycloak', { adminClientId: '', adminClientSecret: '', groupDiscoveryMode: 'manual' }));
  });

  it('requires the explicit remove action to clear stored group directory credentials', async () => {
    render(<IdentityManagement />);
    await waitFor(() => expect(mocks.providers).toHaveBeenCalled());
    await userEvent.click(screen.getByRole('button', { name: 'Edit Corporate Keycloak' }));
    expect(screen.getByRole('combobox', { name: 'Group mapping method' })).toHaveValue('native');
    await userEvent.clear(screen.getByLabelText(/Admin client ID/));
    await userEvent.click(screen.getByRole('button', { name: 'Save provider' }));

    await waitFor(() => expect(mocks.showError).toHaveBeenCalled());
    expect(mocks.updateProvider).not.toHaveBeenCalled();
  });

  it.each([
    'https://console.test/api/v1/auth/oidc/other/callback',
    'http://console.test/api/v1/auth/oidc/corp-keycloak/callback',
    'https://console.test/api/v1/auth/oidc/corp-keycloak/callback?next=other',
  ])('rejects an invalid callback URL before updating the provider: %s', async (callbackURL) => {
    render(<IdentityManagement />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Corporate Keycloak' }));
    const callback = screen.getByRole('textbox', { name: 'Callback URL' });
    fireEvent.change(callback, { target: { value: callbackURL } });
    await userEvent.click(screen.getByRole('button', { name: 'Save provider' }));
    expect(mocks.showError).toHaveBeenCalledWith('Could not save identity provider', expect.stringContaining('Callback URL must be HTTPS'));
    expect(mocks.updateProvider).not.toHaveBeenCalled();
  });

  it('accepts an HTTP loopback callback for a local Keycloak test', async () => {
    render(<IdentityManagement />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Corporate Keycloak' }));
    const callback = screen.getByRole('textbox', { name: 'Callback URL' });
    fireEvent.change(callback, { target: { value: 'http://127.0.0.1:8080/api/v1/auth/oidc/corp-keycloak/callback' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Admin client ID' }), { target: { value: 'group-reader' } });
    await userEvent.click(screen.getByRole('button', { name: 'Save provider' }));
    await waitFor(() => expect(mocks.updateProvider).toHaveBeenCalledWith('corp-keycloak', expect.objectContaining({
      redirectUrl: 'http://127.0.0.1:8080/api/v1/auth/oidc/corp-keycloak/callback',
    })));
  });

  it('disables a provider switch while its update is pending', async () => {
    let completeUpdate!: () => void;
    mocks.updateProvider.mockImplementation(() => new Promise<void>(resolve => { completeUpdate = resolve; }));
    render(<IdentityManagement />);
    const providerSwitch = await screen.findByLabelText('Enabled');
    await userEvent.click(providerSwitch);
    expect(providerSwitch).toBeDisabled();
    expect(mocks.updateProvider).toHaveBeenCalledTimes(1);
    completeUpdate();
    await waitFor(() => expect(mocks.providers).toHaveBeenCalledTimes(2));
  });

  it('accepts provider deletion, refreshes provider and group lists, and reports success', async () => {
    mocks.providers.mockResolvedValueOnce([{ id: 'corp-keycloak', type: 'keycloak', displayName: 'Corporate Keycloak', issuer: 'https://id.test/realms/corp', clientId: 'login', redirectUrl: 'https://console.test/api/v1/auth/oidc/corp-keycloak/callback', enabled: true, source: 'secret', hasClientSecret: true, hasAdminClientSecret: true }]).mockResolvedValueOnce([]);
    render(<IdentityManagement />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Corporate Keycloak' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete identity provider?' });
    expect(within(dialog).getByText(/OIDC user records and blacklist entries are retained/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    await waitFor(() => expect(mocks.deleteProvider).toHaveBeenCalledWith('corp-keycloak'));
    await waitFor(() => expect(mocks.providers).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(mocks.listGroups).toHaveBeenCalledTimes(2));
    expect(mocks.showSuccess).toHaveBeenCalledWith('Identity provider deleted');
  });

  it('reports a failed post-delete refresh and lets the admin retry without deleting again', async () => {
    mocks.providers.mockResolvedValueOnce([{ id: 'corp-keycloak', type: 'keycloak', displayName: 'Corporate Keycloak', issuer: 'https://id.test/realms/corp', clientId: 'login', redirectUrl: 'https://console.test/api/v1/auth/oidc/corp-keycloak/callback', enabled: true, source: 'secret', hasClientSecret: true, hasAdminClientSecret: true }]).mockResolvedValueOnce([]);
    mocks.listGroups.mockResolvedValueOnce([{ id: 'user', name: 'User', clusterPermissions: {}, externalGroups: [] }])
      .mockRejectedValueOnce(new Error('temporary group API error'))
      .mockResolvedValueOnce([{ id: 'user', name: 'User', clusterPermissions: {}, externalGroups: [] }]);
    render(<IdentityManagement />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Corporate Keycloak' }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Delete identity provider?' })).getByRole('button', { name: 'Confirm' }));

    expect(await screen.findByRole('button', { name: 'Retry group list' })).toBeInTheDocument();
    expect(mocks.showError).toHaveBeenCalledWith(
      'Identity action completed, but the lists could not be refreshed',
      expect.stringContaining('The action has already completed.'),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Retry group list' }));
    await waitFor(() => expect(mocks.listGroups).toHaveBeenCalledTimes(3));
    expect(mocks.deleteProvider).toHaveBeenCalledTimes(1);
  });

  it('keeps a confirmation open and blocks cancel while its action is in flight', async () => {
    let finishDelete!: () => void;
    mocks.deleteProvider.mockImplementation(() => new Promise<void>(resolve => { finishDelete = resolve; }));
    render(<IdentityManagement />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Corporate Keycloak' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete identity provider?' });
    const confirm = within(dialog).getByRole('button', { name: 'Confirm' });
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
    await userEvent.click(confirm);

    expect(confirm).toBeDisabled();
    expect(cancel).toBeDisabled();
    await userEvent.click(cancel);
    expect(screen.getByRole('dialog', { name: 'Delete identity provider?' })).toBeInTheDocument();
    finishDelete();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Delete identity provider?' })).not.toBeInTheDocument());
  });
});
