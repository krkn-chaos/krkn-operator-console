/**
 * MCPClientsCard component
 *
 * Settings tab body for managing MCP clients: admin-created service accounts
 * that authenticate ONLY to the MCP endpoint (/api/mcp) with long-lived
 * tokens. MCP client tokens cannot sign in to this console.
 *
 * **Features:**
 * - Persistent info/warning alert about the MCP endpoint and mcp.enabled
 * - Table of MCP clients with token status derived via deriveMCPClientTokenState
 * - Row kebab menu: Edit, Manage groups, Issue/Rotate token, Revoke token,
 *   Disable/Enable, Delete (with confirmation modals)
 * - One-time token reveal handled by TokenRevealModal; the token value lives
 *   ONLY in this component's useState and is cleared on close — never in a
 *   reducer, context, URL, log, or toast
 * - Loading / empty / error / 404-unsupported (old operator) states
 *
 * @component
 */

import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardTitle,
  Dropdown,
  DropdownItem,
  DropdownList,
  EmptyState,
  EmptyStateBody,
  EmptyStateIcon,
  Flex,
  FlexItem,
  Label,
  MenuToggle,
  Spinner,
  Title,
  Tooltip,
} from '@patternfly/react-core';
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table';
import {
  BanIcon,
  CheckIcon,
  EllipsisVIcon,
  KeyIcon,
  PlusCircleIcon,
  RobotIcon as MCPClientIcon,
  TrashIcon,
  EditIcon,
  UsersIcon,
  SyncIcon,
} from '@patternfly/react-icons';
import { mcpClientsApi } from '../../services/mcpClientsApi';
import { isApiError } from '../../utils/apiClient';
import {
  deriveMCPClientTokenState,
  formatExpiry,
  type MCPClientTokenState,
} from '../../utils/mcpClientTokenStatus';
import { useNotifications } from '../../hooks/useNotifications';
import type { IssueMCPClientTokenResponse, MCPClientDetails } from '../../types/api';
import { CreateMCPClientModal } from './CreateMCPClientModal';
import { EditMCPClientModal } from './EditMCPClientModal';
import { MCPClientGroupsModal } from './MCPClientGroupsModal';
import { MCPClientConfirmModal, type MCPClientConfirmAction } from './MCPClientConfirmModal';
import { TokenRevealModal } from './TokenRevealModal';

const TOKEN_LABEL_COLORS: Record<MCPClientTokenState, 'green' | 'orange' | 'red' | 'grey'> = {
  active: 'green',
  expiring: 'orange',
  expired: 'red',
  none: 'grey',
  disabled: 'grey',
};

const WITHIN_FIVE_MINUTES_MS = 5 * 60 * 1000;

interface MCPClientsCardProps {
  /** Optional navigation to the Users & Groups settings tab */
  onNavigateToGroups?: () => void;
}

interface TokenRevealState {
  token: string;
  tokenId: string;
  expiresAt: string;
  mcpClientName: string;
}

/** Maps action errors to user-facing messages (never includes token values). */
function actionErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    switch (error.status) {
      case 400:
      case 409:
        return error.message;
      case 403:
        return 'Admin privileges required';
      case 404:
        return 'Krkn MCP client no longer exists';
      default:
        return 'Something went wrong. Please try again.';
    }
  }
  return error instanceof Error ? error.message : 'Unknown error';
}

export function MCPClientsCard({ onNavigateToGroups }: MCPClientsCardProps = {}) {
  const { showSuccess, showError } = useNotifications();

  const [mcpClients, setMCPClients] = useState<MCPClientDetails[]>([]);
  const [mcpEnabled, setMcpEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  /** 'error' = fetch failed (retryable), 'unsupported' = HTTP 404 (old operator) */
  const [loadError, setLoadError] = useState<'error' | 'unsupported' | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingMCPClient, setEditingMCPClient] = useState<MCPClientDetails | null>(null);
  const [groupsMCPClient, setGroupsMCPClient] = useState<MCPClientDetails | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ action: MCPClientConfirmAction; mcpClient: MCPClientDetails } | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [actionSubmitting, setActionSubmitting] = useState(false);

  // The one-time token value lives ONLY here, in useState. Cleared on close.
  const [tokenReveal, setTokenReveal] = useState<TokenRevealState | null>(null);

  const loadMCPClients = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await mcpClientsApi.listMCPClients();
      setMCPClients(data.mcpClients);
      setMcpEnabled(data.mcpEnabled);
    } catch (error) {
      setMCPClients([]);
      if (isApiError(error) && error.status === 404) {
        // Old operator without MCP client support — no retry loop
        setLoadError('unsupported');
      } else {
        setLoadError('error');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMCPClients();
  }, [loadMCPClients]);

  /** Shared error handling for kebab/confirm actions. Returns an inline message. */
  const handleActionError = (error: unknown): string => {
    const message = actionErrorMessage(error);
    if (isApiError(error) && error.status === 404) {
      loadMCPClients(); // refetch — the MCP client is gone
    }
    return message;
  };

  const handleIssueToken = async (mcpClient: MCPClientDetails) => {
    setOpenDropdownId(null);
    try {
      const issued: IssueMCPClientTokenResponse = await mcpClientsApi.issueMCPClientToken(mcpClient.name);
      setTokenReveal({
        token: issued.token,
        tokenId: issued.tokenId,
        expiresAt: issued.expiresAt,
        mcpClientName: mcpClient.name,
      });
      // Success toast never contains the token value
      showSuccess('Token issued', `A new token was issued for "${mcpClient.name}" — it is shown only once.`);
      loadMCPClients();
    } catch (error) {
      showError('Failed to issue token', handleActionError(error));
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    const { action, mcpClient } = confirmAction;

    setActionSubmitting(true);
    setConfirmError(null);
    try {
      switch (action) {
        case 'rotate': {
          const issued = await mcpClientsApi.issueMCPClientToken(mcpClient.name);
          setConfirmAction(null);
          setTokenReveal({
            token: issued.token,
            tokenId: issued.tokenId,
            expiresAt: issued.expiresAt,
            mcpClientName: mcpClient.name,
          });
          showSuccess('Token rotated', `A new token was issued for "${mcpClient.name}" — it is shown only once.`);
          loadMCPClients();
          break;
        }
        case 'revoke':
          await mcpClientsApi.revokeMCPClientToken(mcpClient.name);
          showSuccess('Token revoked', `The token for "${mcpClient.name}" has been revoked`);
          setConfirmAction(null);
          loadMCPClients();
          break;
        case 'disable':
          await mcpClientsApi.setMCPClientDisabled(mcpClient.name, true);
          showSuccess('Krkn MCP client disabled', `Krkn MCP client "${mcpClient.name}" has been disabled`);
          setConfirmAction(null);
          loadMCPClients();
          break;
        case 'enable':
          await mcpClientsApi.setMCPClientDisabled(mcpClient.name, false);
          showSuccess('Krkn MCP client enabled', `Krkn MCP client "${mcpClient.name}" has been enabled`);
          setConfirmAction(null);
          loadMCPClients();
          break;
        case 'delete':
          await mcpClientsApi.deleteMCPClient(mcpClient.name);
          showSuccess('Krkn MCP client deleted', `Krkn MCP client "${mcpClient.name}" has been deleted`);
          setConfirmAction(null);
          loadMCPClients();
          break;
      }
    } catch (error) {
      // Inline in the confirm modal (400/409 server message, 403 admin,
      // 404 gone + refetch, 500 generic + retry via the confirm button)
      setConfirmError(handleActionError(error));
    } finally {
      setActionSubmitting(false);
    }
  };

  const openConfirm = (action: MCPClientConfirmAction, mcpClient: MCPClientDetails) => {
    setOpenDropdownId(null);
    setConfirmError(null);
    setConfirmAction({ action, mcpClient });
  };

  const formatLastUsed = (mcpClient: MCPClientDetails): string => {
    if (!mcpClient.lastUsedAt) {
      return 'Never';
    }
    const lastUsed = new Date(mcpClient.lastUsedAt);
    if (Number.isNaN(lastUsed.getTime())) {
      return 'Never';
    }
    const withinFiveMinutes = Date.now() - lastUsed.getTime() < WITHIN_FIVE_MINUTES_MS;
    return `${lastUsed.toLocaleString()}${withinFiveMinutes ? ' (within 5 min)' : ''}`;
  };

  const formatCreated = (mcpClient: MCPClientDetails): string => {
    const created = new Date(mcpClient.createdAt);
    return Number.isNaN(created.getTime()) ? '—' : created.toLocaleString();
  };

  const renderTokenExpiry = (mcpClient: MCPClientDetails): string => {
    if (!mcpClient.tokenId || !mcpClient.tokenExpiresAt) {
      return '—';
    }
    return formatExpiry(mcpClient.tokenExpiresAt, new Date());
  };

  const renderKebab = (mcpClient: MCPClientDetails) => {
    const state = deriveMCPClientTokenState(mcpClient, new Date());
    const canIssue = (state === 'none' || state === 'expired') && !mcpClient.disabled;
    const canRotate = (state === 'active' || state === 'expiring') && !mcpClient.disabled;
    const canRevoke = mcpClient.tokenId !== '';

    return (
      <Dropdown
        isOpen={openDropdownId === mcpClient.name}
        onOpenChange={(isOpen) => setOpenDropdownId(isOpen ? mcpClient.name : null)}
        toggle={(toggleRef) => (
          <MenuToggle
            ref={toggleRef}
            onClick={() => setOpenDropdownId(openDropdownId === mcpClient.name ? null : mcpClient.name)}
            variant="plain"
            aria-label={`Krkn MCP client actions for ${mcpClient.name}`}
          >
            <EllipsisVIcon />
          </MenuToggle>
        )}
      >
        <DropdownList>
          <DropdownItem
            key="edit"
            icon={<EditIcon />}
            onClick={() => {
              setEditingMCPClient(mcpClient);
              setOpenDropdownId(null);
            }}
          >
            Edit
          </DropdownItem>
          <DropdownItem
            key="groups"
            icon={<UsersIcon />}
            onClick={() => {
              setGroupsMCPClient(mcpClient);
              setOpenDropdownId(null);
            }}
          >
            Manage groups
          </DropdownItem>
          {canRotate ? (
            <DropdownItem
              key="rotate"
              icon={<SyncIcon />}
              onClick={() => openConfirm('rotate', mcpClient)}
            >
              Rotate token
            </DropdownItem>
          ) : mcpClient.disabled ? (
            <Tooltip content="Enable the Krkn MCP client to issue a token" position="left">
              <DropdownItem key="issue" icon={<KeyIcon />} isDisabled>
                Issue token
              </DropdownItem>
            </Tooltip>
          ) : (
            <DropdownItem
              key="issue"
              icon={<KeyIcon />}
              isDisabled={!canIssue}
              onClick={() => canIssue && handleIssueToken(mcpClient)}
            >
              Issue token
            </DropdownItem>
          )}
          {canRevoke && (
            <DropdownItem
              key="revoke"
              icon={<BanIcon />}
              onClick={() => openConfirm('revoke', mcpClient)}
            >
              Revoke token
            </DropdownItem>
          )}
          <DropdownItem
            key="disable"
            icon={<BanIcon />}
            onClick={() => openConfirm(mcpClient.disabled ? 'enable' : 'disable', mcpClient)}
          >
            {mcpClient.disabled ? 'Enable' : 'Disable'}
          </DropdownItem>
          <DropdownItem
            key="delete"
            icon={<TrashIcon />}
            onClick={() => openConfirm('delete', mcpClient)}
            style={{ color: 'var(--pf-v5-global--danger-color--100)' }}
          >
            Delete
          </DropdownItem>
        </DropdownList>
      </Dropdown>
    );
  };

  const endpoint = `${window.location.origin}/api/mcp`;

  return (
    <Card>
      <CardTitle>
        <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }}>
          <FlexItem>
            <Title headingLevel="h2" size="lg">
              Krkn MCP clients ({mcpClients.length})
            </Title>
          </FlexItem>
          <FlexItem>
            <Button variant="primary" icon={<PlusCircleIcon />} onClick={() => setIsCreateOpen(true)}>
              Create Krkn MCP client
            </Button>
          </FlexItem>
        </Flex>
      </CardTitle>
      <CardBody>
        {mcpEnabled ? (
          <Alert
            variant="info"
            title="Krkn MCP tokens authenticate only to the MCP endpoint"
            isInline
            style={{ marginBottom: '1rem' }}
          >
            <p>
              Krkn MCP tokens authenticate ONLY to the MCP endpoint <code>{endpoint}</code>, enabled
              by the operator setting <code>mcp.enabled</code> / <code>KRKN_MCP_ENABLED</code>.
            </p>
            <p>Krkn MCP tokens cannot sign in to this console.</p>
          </Alert>
        ) : (
          <Alert
            variant="warning"
            title="MCP endpoint is disabled on this operator"
            isInline
            style={{ marginBottom: '1rem' }}
          >
            MCP endpoint is disabled on this operator — issued tokens will not work until it is
            enabled. Tokens authenticate only to <code>{endpoint}</code> (setting{' '}
            <code>mcp.enabled</code> / <code>KRKN_MCP_ENABLED</code>) and cannot sign in to this
            console.
          </Alert>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <Spinner size="xl" />
          </div>
        ) : loadError === 'unsupported' ? (
          <EmptyState>
            <EmptyStateIcon icon={MCPClientIcon} />
            <Title headingLevel="h3" size="lg">
              Krkn MCP clients are not supported by this operator version
            </Title>
            <EmptyStateBody>
              Update the krkn operator to manage Krkn MCP clients from this console.
            </EmptyStateBody>
          </EmptyState>
        ) : loadError === 'error' ? (
          <EmptyState>
            <EmptyStateIcon icon={MCPClientIcon} />
            <Title headingLevel="h3" size="lg">
              Failed to load Krkn MCP clients
            </Title>
            <EmptyStateBody>
              An error occurred while loading the Krkn MCP clients list.
            </EmptyStateBody>
            <Button variant="primary" onClick={loadMCPClients}>
              Retry
            </Button>
          </EmptyState>
        ) : mcpClients.length === 0 ? (
          <EmptyState>
            <EmptyStateIcon icon={MCPClientIcon} />
            <Title headingLevel="h3" size="lg">
              No Krkn MCP clients yet
            </Title>
            <EmptyStateBody>
              Krkn MCP clients are service accounts that authenticate to the MCP endpoint. Create one to let
              automated clients run chaos scenarios.
            </EmptyStateBody>
            <Button variant="primary" onClick={() => setIsCreateOpen(true)}>
              Create Krkn MCP client
            </Button>
          </EmptyState>
        ) : (
          <Table variant="compact" borders aria-label="Krkn MCP clients list">
            <Thead>
              <Tr>
                <Th>Name</Th>
                <Th>Description</Th>
                <Th>Groups</Th>
                <Th>Token status</Th>
                <Th>Token expiry</Th>
                <Th>Last used</Th>
                <Th>Created</Th>
                <Th>Actions</Th>
              </Tr>
            </Thead>
            <Tbody>
              {mcpClients.map((mcpClient) => {
                const state = deriveMCPClientTokenState(mcpClient, new Date());
                return (
                  <Tr key={mcpClient.name}>
                    <Td dataLabel="Name">
                      <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsXs' }}>
                        <FlexItem>
                          <strong>{mcpClient.name}</strong>
                        </FlexItem>
                        {mcpClient.disabled && (
                          <FlexItem>
                            <Label color="grey" icon={<BanIcon />}>
                              Disabled
                            </Label>
                          </FlexItem>
                        )}
                      </Flex>
                    </Td>
                    <Td dataLabel="Description">{mcpClient.description || '—'}</Td>
                    <Td dataLabel="Groups">
                      {mcpClient.groups.length === 0 ? (
                        '—'
                      ) : (
                        <Flex spaceItems={{ default: 'spaceItemsXs' }}>
                          {mcpClient.groups.map((group) => (
                            <FlexItem key={group}>
                              <Label color="blue">{group}</Label>
                            </FlexItem>
                          ))}
                        </Flex>
                      )}
                    </Td>
                    <Td dataLabel="Token status">
                      <Label color={TOKEN_LABEL_COLORS[state]} icon={state === 'active' ? <CheckIcon /> : undefined}>
                        {state}
                      </Label>
                    </Td>
                    <Td dataLabel="Token expiry">{renderTokenExpiry(mcpClient)}</Td>
                    <Td dataLabel="Last used">{formatLastUsed(mcpClient)}</Td>
                    <Td dataLabel="Created">{formatCreated(mcpClient)}</Td>
                    <Td dataLabel="Actions">{renderKebab(mcpClient)}</Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
        )}
      </CardBody>

      <CreateMCPClientModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => {
          setIsCreateOpen(false);
          loadMCPClients();
        }}
        onTokenIssued={(issued, mcpClientName) =>
          setTokenReveal({
            token: issued.token,
            tokenId: issued.tokenId,
            expiresAt: issued.expiresAt,
            mcpClientName,
          })
        }
      />

      {editingMCPClient && (
        <EditMCPClientModal
          mcpClient={editingMCPClient}
          isOpen={true}
          onClose={() => setEditingMCPClient(null)}
          onSuccess={() => {
            setEditingMCPClient(null);
            loadMCPClients();
          }}
        />
      )}

      {groupsMCPClient && (
        <MCPClientGroupsModal
          mcpClient={groupsMCPClient}
          isOpen={true}
          onClose={() => setGroupsMCPClient(null)}
          onSuccess={() => {
            setGroupsMCPClient(null);
            loadMCPClients();
          }}
          onNavigateToGroups={onNavigateToGroups}
        />
      )}

      <MCPClientConfirmModal
        action={confirmAction?.action ?? 'delete'}
        mcpClientName={confirmAction?.mcpClient.name ?? ''}
        isOpen={confirmAction !== null}
        isSubmitting={actionSubmitting}
        error={confirmError}
        onClose={() => {
          setConfirmAction(null);
          setConfirmError(null);
        }}
        onConfirm={handleConfirmAction}
      />

      {tokenReveal && (
        <TokenRevealModal
          isOpen={true}
          mcpClientName={tokenReveal.mcpClientName}
          token={tokenReveal.token}
          tokenId={tokenReveal.tokenId}
          expiresAt={tokenReveal.expiresAt}
          onClose={() => setTokenReveal(null)}
        />
      )}
    </Card>
  );
}
