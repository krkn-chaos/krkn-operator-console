import { useState, useEffect, useRef } from 'react';
import {
  Card,
  CardTitle,
  CardBody,
  PageSection,
  Title,
  Tabs,
  Tab,
  TabTitleText,
  EmptyState,
  EmptyStateIcon,
  EmptyStateBody,
  Button,
  Flex,
  FlexItem,
  Spinner,
  Alert,
  Accordion,
  AccordionItem,
  AccordionContent,
  AccordionToggle,
  Badge,
  Switch,
  Bullseye,
} from '@patternfly/react-core';
import { RegistryIcon } from '@patternfly/react-icons';
import { useSearchParams } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { useProviderConfigPoller } from '../hooks/useProviderConfigPoller';
import { useNotifications } from '../hooks/useNotifications';
import { useRole } from '../hooks/useRole';
import { providersApi } from '../services/providersApi';
import { TargetsList } from './TargetsList';
import { ProviderConfigTab } from './ProviderConfigTab';
import { UserManagement } from './UserManagement';
import { RegistriesCard } from './RegistriesCard';
import { ElasticsearchConfigsCard } from './ElasticsearchConfigsCard';
import { MCPClientsCard } from './MCPClientManagement';
import { CloudCredentialsCard } from './CloudCredentialsCard';
import { WorkspacesCard } from './WorkspacesCard';
import { BackupRestoreCard } from './BackupRestoreCard';
import { SignatureVerificationSettings } from './SignatureVerificationSettings';
import { VisualizeInstallCard } from './VisualizeInstallCard';

// Deep-linkable tab names for /app?page=settings&tab=<name>, so other
// surfaces (e.g. the rollback workspace warning) can link straight to a tab.
const SETTINGS_TAB_KEYS: Record<string, string | number> = {
  'cluster-targets': 0,
  'users-groups': 1,
  'private-registries': 2,
  'provider-configuration': 3,
  elasticsearch: 4,
  'cloud-credentials': 5,
  workspaces: 6,
  'krkn-visualize': 7,
  'backup-restore': 8,
};

// Tabs rendered only for admins; a non-admin opening ?tab=<name> for one of
// these falls back to the first tab instead of selecting a missing tab.
const ADMIN_ONLY_TAB_KEYS = new Set<string | number>([0, 2, 3, 4, 5, 6, 7, 8]);

export function Settings() {
  const { state, dispatch } = useAppContext();
  const { showSuccess, showError } = useNotifications();
  const { isAdmin } = useRole();
  const [searchParams] = useSearchParams();
  const [activeTabKey, setActiveTabKey] = useState<string | number>(() => {
    // Users & Groups (1) is the only tab non-admins can open.
    const fallback = isAdmin ? 0 : 1;
    const requested = SETTINGS_TAB_KEYS[searchParams.get('tab') ?? ''] ?? fallback;
    if (!isAdmin && ADMIN_ONLY_TAB_KEYS.has(requested)) {
      return fallback;
    }
    return requested;
  });
  const [isLoadingProviders, setIsLoadingProviders] = useState(false);
  const [expandedAccordionItems, setExpandedAccordionItems] = useState<string[]>([]);
  const [togglingProvider, setTogglingProvider] = useState<string | null>(null);
  const previousTabKeyRef = useRef<string | number>(0);

  // Use provider config poller
  useProviderConfigPoller();

  // Reset provider config when entering Provider Configuration tab (eventKey 3)
  useEffect(() => {
    const previousTabKey = previousTabKeyRef.current;

    // If we're switching TO tab 3 (from any other tab)
    if (activeTabKey === 3 && previousTabKey !== 3) {
      dispatch({ type: 'PROVIDER_CONFIG_RESET' });
    }

    // Update previous tab key for next comparison
    previousTabKeyRef.current = activeTabKey;
  }, [activeTabKey, dispatch]);

  // Fetch providers on mount
  useEffect(() => {
    async function fetchProviders() {
      setIsLoadingProviders(true);
      try {
        const providers = await providersApi.listProviders();
        dispatch({ type: 'PROVIDERS_LOADED', payload: { providers } });
      } catch (error) {
        // Silent failure
      } finally {
        setIsLoadingProviders(false);
      }
    }

    fetchProviders();
  }, [dispatch]);

  // Create provider config request when Provider Configuration tab is opened
  useEffect(() => {
    // Only create request if:
    // 1. Provider Configuration tab is active (eventKey 3)
    // 2. Providers are loaded
    // 3. Config request hasn't been created yet or is idle
    if (
      activeTabKey === 3 &&
      state.providers &&
      state.providers.length > 0 &&
      state.providerConfigStatus === 'idle'
    ) {
      const createConfigRequest = async () => {
        dispatch({ type: 'PROVIDER_CONFIG_CREATE_START' });
        try {
          const uuid = await providersApi.createProviderConfigRequest();
          dispatch({ type: 'PROVIDER_CONFIG_CREATE_SUCCESS', payload: { uuid } });
        } catch (error) {
          dispatch({
            type: 'PROVIDER_CONFIG_ERROR',
            payload: { error: error instanceof Error ? error.message : 'Failed to create config request' }
          });
        }
      };

      createConfigRequest();
    }
  }, [activeTabKey, state.providers, state.providerConfigStatus, dispatch]);

  const handleBack = () => {
    dispatch({ type: 'GO_BACK' });
  };

  const handleToggleActive = async (providerName: string, checked: boolean) => {
    setTogglingProvider(providerName);
    try {
      await providersApi.updateProviderStatus(providerName, checked);

      // Update provider status in state
      dispatch({
        type: 'PROVIDER_STATUS_UPDATED',
        payload: { name: providerName, active: checked }
      });

      showSuccess(
        'Provider Updated',
        `${providerName} has been ${checked ? 'activated' : 'deactivated'}`
      );

      // If deactivating, collapse the accordion item
      if (!checked) {
        setExpandedAccordionItems((prev) => prev.filter((name) => name !== providerName));
      }
    } catch (error) {
      showError(
        'Failed to Update Provider',
        error instanceof Error ? error.message : 'Unknown error'
      );
    } finally {
      setTogglingProvider(null);
    }
  };

  return (
    <PageSection isFilled>
      <Card style={{ position: 'relative' }}>
        {/* Loading Overlay - Covers entire Card */}
        {(isLoadingProviders || state.providerConfigStatus === 'creating' || state.providerConfigStatus === 'polling') && activeTabKey === 3 && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '8px',
            }}
          >
            <Bullseye>
              <div style={{ textAlign: 'center', color: 'white' }}>
                <Spinner size="xl" />
                <Title headingLevel="h3" size="lg" style={{ marginTop: '1rem', color: 'white' }}>
                  Loading...
                </Title>
              </div>
            </Bullseye>
          </div>
        )}

        <CardTitle>
          <Flex justifyContent={{ default: 'justifyContentSpaceBetween' }} alignItems={{ default: 'alignItemsCenter' }}>
            <FlexItem>
              <Title headingLevel="h1" size="lg">
                Settings
              </Title>
            </FlexItem>
            <FlexItem>
              <Button variant="link" onClick={handleBack}>
                ← Back to Jobs
              </Button>
            </FlexItem>
          </Flex>
        </CardTitle>
        <CardBody>
          <Tabs
            activeKey={activeTabKey}
            onSelect={(_event, tabIndex) => setActiveTabKey(tabIndex)}
          >
            {isAdmin && (
              <Tab eventKey={0} title={<TabTitleText>Cluster Targets</TabTitleText>}>
                <div style={{ marginTop: '1.5rem' }}>
                  <TargetsList />
                </div>
              </Tab>
            )}
            <Tab eventKey={1} title={<TabTitleText>Users & Groups</TabTitleText>}>
              <div style={{ marginTop: '1.5rem' }}>
                <UserManagement />
              </div>
            </Tab>

            {/* Private Registries Tab - Admin Only */}
            {isAdmin && (
              <Tab eventKey={2} title={<TabTitleText>Private Registries</TabTitleText>}>
                <div style={{ marginTop: '1.5rem' }}>
                  <RegistriesCard />
                  <div style={{ marginTop: '2rem' }}>
                    <SignatureVerificationSettings />
                  </div>
                </div>
              </Tab>
            )}

            {/* Elasticsearch Configuration Tab - Admin Only */}
            {isAdmin && (
              <Tab eventKey={4} title={<TabTitleText>Elasticsearch</TabTitleText>}>
                <div style={{ marginTop: '1.5rem' }}>
                  <ElasticsearchConfigsCard />
                </div>
              </Tab>
            )}

            {/* Cloud Credentials Tab - Admin Only */}
            {isAdmin && (
              <Tab eventKey={5} title={<TabTitleText>Cloud Credentials</TabTitleText>}>
                <div style={{ marginTop: '1.5rem' }}>
                  <CloudCredentialsCard />
                </div>
              </Tab>
            )}

            {isAdmin && (
              <Tab eventKey={6} title={<TabTitleText>Workspaces</TabTitleText>}>
                <div style={{ marginTop: '1.5rem' }}><WorkspacesCard /></div>
              </Tab>
            )}

            {isAdmin && (
              <Tab eventKey={7} title={<TabTitleText>krkn-visualize</TabTitleText>}>
                <div style={{ marginTop: '1.5rem' }}>
                  <VisualizeInstallCard />
                </div>
              </Tab>
            )}

            {/* Provider Configuration Tab - Admin Only */}
            {isAdmin && (
              <Tab eventKey={3} title={<TabTitleText>Provider Configuration</TabTitleText>}>
              <div style={{ marginTop: '1.5rem' }}>
                {!isLoadingProviders && (!state.providers || state.providers.length === 0) && (
                  <EmptyState>
                    <EmptyStateIcon icon={RegistryIcon} />
                    <Title headingLevel="h2" size="lg">
                      No Providers Available
                    </Title>
                    <EmptyStateBody>
                      No target providers are currently registered with the system.
                    </EmptyStateBody>
                  </EmptyState>
                )}

                {!isLoadingProviders && state.providers && state.providers.length > 0 && (
                  <>
                    {/* Error Alert */}
                    {state.providerConfigStatus === 'error' && (
                      <Alert variant="danger" title="Failed to Load Provider Configuration" style={{ marginBottom: '1rem' }}>
                        An error occurred while loading provider schemas. Please try refreshing the page.
                      </Alert>
                    )}

                    {/* Provider accordion */}
                    {(state.providerConfigStatus === 'ready' || state.providerConfigStatus === 'polling') && (
                      <Accordion asDefinitionList={false}>
                        {state.providers.map((provider) => {
                          const isExpanded = expandedAccordionItems.includes(provider.name);
                          const canExpand = provider.active;

                          return (
                            <AccordionItem key={provider.name}>
                              <AccordionToggle
                                onClick={() => {
                                  // Only allow expansion if provider is active
                                  if (!canExpand) return;

                                  setExpandedAccordionItems((prev) =>
                                    isExpanded
                                      ? prev.filter((name) => name !== provider.name)
                                      : [...prev, provider.name]
                                  );
                                }}
                                isExpanded={isExpanded}
                                id={`accordion-toggle-${provider.name}`}
                              >
                                <Flex
                                  alignItems={{ default: 'alignItemsCenter' }}
                                  spaceItems={{ default: 'spaceItemsSm' }}
                                  justifyContent={{ default: 'justifyContentSpaceBetween' }}
                                  style={{ width: '100%' }}
                                >
                                  <FlexItem>
                                    <Flex alignItems={{ default: 'alignItemsCenter' }} spaceItems={{ default: 'spaceItemsSm' }}>
                                      <FlexItem>{provider.name}</FlexItem>
                                      <FlexItem>
                                        <Badge isRead={provider.active}>
                                          {provider.active ? 'Active' : 'Inactive'}
                                        </Badge>
                                      </FlexItem>
                                    </Flex>
                                  </FlexItem>
                                  <FlexItem>
                                    <Switch
                                      id={`${provider.name}-active-switch`}
                                      label=""
                                      labelOff=""
                                      isChecked={provider.active}
                                      onChange={(event, checked) => {
                                        event.stopPropagation(); // Prevent accordion toggle
                                        handleToggleActive(provider.name, checked);
                                      }}
                                      isDisabled={togglingProvider === provider.name}
                                    />
                                  </FlexItem>
                                </Flex>
                              </AccordionToggle>
                              <AccordionContent
                                id={`accordion-content-${provider.name}`}
                                isHidden={!isExpanded}
                              >
                                <ProviderConfigTab
                                  provider={provider}
                                  schema={state.providerConfigData?.[provider.name] || null}
                                  uuid={state.providerConfigUuid || ''}
                                />
                              </AccordionContent>
                            </AccordionItem>
                          );
                        })}
                      </Accordion>
                    )}
                  </>
                )}
              </div>
              </Tab>
            )}

            {/* Backup & Restore Tab - Admin Only */}
            {isAdmin && (
              <Tab eventKey={8} title={<TabTitleText>Backup & Restore</TabTitleText>}>
                <div style={{ marginTop: '1.5rem' }}>
                  <BackupRestoreCard />
                </div>
              </Tab>
            )}

            {/* Krkn MCP Clients Tab - Admin Only */}
            {isAdmin && (
              <Tab eventKey={9} title={<TabTitleText>Krkn MCP</TabTitleText>}>
                <div style={{ marginTop: '1.5rem' }}>
                  <MCPClientsCard onNavigateToGroups={() => setActiveTabKey(1)} />
                </div>
              </Tab>
            )}
          </Tabs>
        </CardBody>
      </Card>
    </PageSection>
  );
}
