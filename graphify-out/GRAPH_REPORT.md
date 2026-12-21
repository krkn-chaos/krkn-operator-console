# Graph Report - krkn-operator-console  (2026-12-21)

## Corpus Check
- 446 files · ~372,123 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 29 file(s) not represented in the graph (top: .css 17, (none) 6, .jsonl 2)

## Summary
- 2795 nodes · 7688 edges · 142 communities (128 shown, 14 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 73 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f45471e7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- CreateRun.tsx
- OperatorApiClient
- @patternfly/react-core
- krknAiState.ts
- Settings.tsx
- groupsApi.ts
- resiliencyHistoryReport.ts
- vitest
- elasticsearchApi.ts
- websocket.ts
- API Documentation
- handlers.ts
- Krkn Operator Console - Development Progress
- API Endpoints
- CloudCredentialsCard.tsx
- provider.ts
- ResiliencyHistoryChart.tsx
- GraphRunDetail.tsx
- UsersCard.tsx
- api.ts
- ScenarioRunDetailModal.tsx
- JobsList.tsx
- Provider Configuration API Specification
- DynamicFormBuilder.tsx
- ElasticsearchDataView.tsx
- IdentityManagement
- apiClient.ts
- ElasticsearchAlertsTab.tsx
- krknAiApi.ts
- App.tsx
- ScenarioDetail.tsx
- authService
- react
- ResiliencyHistoryConfigurationTooltip.tsx
- authService.ts
- Frontend Authentication Tasks - Import Guide
- package.json
- RunDetail.tsx
- websocketHandlers.ts
- websocketService
- ScenarioDetail.test.tsx
- usePagination
- BaseApiClient
- StudioContext.tsx
- AuthContext.tsx
- ScenarioExplorer.tsx
- ScenariosList.tsx
- components/JobsList.test.tsx
- graphRunsApi.ts
- CLAUDE.md - Project Instructions
- RunList.tsx
- devDependencies
- Deployment Scripts
- componentsApi.ts
- clusterParameterOptions.ts
- schemaParser.ts
- VisualizeInstallCard.tsx
- components/index.ts
- workflowsApi.test.ts
- compilerOptions
- Krkn Operator Console - Architecture
- dependencies
- Krkn Operator Console - Requirements
- ScenarioConfigStep.tsx
- useRole
- TriggerNodeEditorModal.tsx
- FilesTable.tsx
- KrknAIPage.test.tsx
- useScenarioRunDetail.test.tsx
- ResiliencyHistoryPage.tsx
- studioImport.ts
- useKrknAIOrigins.ts
- krknAiArchive.ts
- UI Style Guide
- index.tsx
- krknAiWebsocketHandlers.ts
- targetAvailability.ts
- ScenarioHealthCharts.tsx
- ClusterMultiSelector.tsx
- useNotifications
- TargetsList.tsx
- MockWebSocket
- scripts
- KrknOperatorTarget CRUD API - Frontend Requirements
- config.ts
- KrknAIRunResource
- Login.tsx
- useWebSocket.test.tsx
- identityApi
- terminalValidation.ts
- KrknAIRunSummary
- Completed Tasks
- UserManagement.test.tsx
- BackupRestoreCard.tsx
- mockServiceWorker.js
- Development
- Functional Requirements
- useClusterDiscovery.test.tsx
- 4. Update Target
- operatorApi.ts
- IdentityManagement.tsx
- REQUIREMENTS.md
- 1. Create Target
- 5. Delete Target
- AppContext.tsx
- RunCategoryActions.test.tsx
- signatureVerificationApi.ts
- compilerOptions
- 2. List Targets
- 3. Get Target by UUID
- Error Responses
- FAQ
- krknAiHandlers.ts
- Agent Instructions
- FileForm.test.tsx
- FitnessChart.tsx
- 2. API Endpoints Integration
- 6. Non-Functional Requirements
- description
- LoadWorkflowSelect.test.tsx
- Registry Management Endpoints
- allowScripts
- 3. UI Components
- 7. Deployment
- 9. Testing Requirements
- AddMembersModal.tsx
- setup.ts
- TARGET_PROVIDER_CONFIG_SPEC.md
- useActiveRunsPoller.test.tsx
- JobStatsSummary.tsx
- RollbackAvailability
- vite-env.d.ts
- User Management Endpoints
- build-and-push.sh
- deploy-k8s.sh
- dev-setup.sh
- logs.sh
- test-local-docker.sh
- undeploy-k8s.sh
- components/TargetsList.test.tsx
- ResiliencyScoreModal.tsx

## God Nodes (most connected - your core abstractions)
1. `vitest` - 179 edges
2. `react` - 140 edges
3. `@patternfly/react-core` - 120 edges
4. `@testing-library/react` - 120 edges
5. `operatorApi` - 93 edges
6. `@patternfly/react-icons` - 73 edges
7. `@testing-library/user-event` - 73 edges
8. `useNotifications()` - 73 edges
9. `OperatorApiClient` - 50 edges
10. `authService` - 42 edges

## Surprising Connections (you probably didn't know these)
- `Phase 3: State Management ✅` --references--> `useAppContext()`  [INFERRED]
  spec.orig/agent-specs/PROGRESS-MVP.md → src/context/AppContext.tsx
- `Request Body` --references--> `CreateTargetRequest`  [INFERRED]
  spec.orig/REQUIREMENTS.md → src/types/api.ts
- `Description` --references--> `ScenariosRequest`  [INFERRED]
  spec.orig/agent-specs/REQUIREMENTS-MVP.md → src/types/api.ts
- `Phase 4: Custom Hooks ✅` --references--> `useTargetPoller()`  [INFERRED]
  spec.orig/agent-specs/PROGRESS-MVP.md → src/hooks/useTargetPoller.ts
- `Error state` --references--> `useNotifications()`  [INFERRED]
  src/UI_STYLE_GUIDE.md → src/hooks/useNotifications.ts

## Import Cycles
- None detected.

## Communities (142 total, 14 thin omitted)

### Community 0 - "CreateRun.tsx"
Cohesion: 0.07
Nodes (55): ClusterComponentsEditor(), ClusterComponentsEditorProps, ComponentLocation, NamespaceComponent, withDisabledFlag(), withNamespaceDisabled(), componentData(), ConfigValidationErrors (+47 more)

### Community 1 - "OperatorApiClient"
Cohesion: 0.05
Nodes (20): groupsResponse, mockAvailableFiles, mockCategories, OperatorApiClient, AvailableFilesResponse, CategoriesListResponse, CategoryEntityAssociationResponse, ClustersResponse (+12 more)

### Community 2 - "@patternfly/react-core"
Cohesion: 0.11
Nodes (17): @patternfly/react-core, @patternfly/react-icons, ActiveRunsModal(), ActiveRunsModalProps, ActiveRunsSummary(), ActiveRunsSummaryProps, ClusterConflictWarningProps, configEntryCellStyle (+9 more)

### Community 3 - "krknAiState.ts"
Cohesion: 0.11
Nodes (36): yaml, buildState(), capturePartialMeasurements(), clone(), commitScenario(), configFiles, configs, createPreviewAiRun() (+28 more)

### Community 4 - "Settings.tsx"
Cohesion: 0.18
Nodes (12): ElasticsearchConfigsCard(), ProviderConfigTab(), RegistriesCard(), ADMIN_ONLY_TAB_KEYS, Settings(), SETTINGS_TAB_KEYS, roleState, SignatureVerificationSettings() (+4 more)

### Community 5 - "groupsApi.ts"
Cohesion: 0.15
Nodes (15): ClusterPermissionsTable(), CreateGroupModal(), CreateGroupModalProps, EditGroupModal(), EditGroupModalProps, GroupsCard(), GroupsCardProps, mockGroups (+7 more)

### Community 6 - "resiliencyHistoryReport.ts"
Cohesion: 0.13
Nodes (44): jspdf, addPageFooters(), buildResiliencyHistoryPdf(), buildSnapshotRows(), clusterDisplayName(), collectConfigurations(), COLORS, ConfigurationRunType (+36 more)

### Community 7 - "vitest"
Cohesion: 0.08
Nodes (12): @testing-library/react, @testing-library/user-event, vitest, mockCredentials, filesResponse, mocks, job, mockGetRollbackAvailability (+4 more)

### Community 8 - "elasticsearchApi.ts"
Cohesion: 0.09
Nodes (24): ElasticsearchAlertsTabProps, config, renderAlerts(), result, showError, ElasticsearchConfigFormProps, mockAlertsResult, mockConfigs (+16 more)

### Community 9 - "websocket.ts"
Cohesion: 0.09
Nodes (33): mockConnectionState, mockDispatch, mockGraphRuns, sendWsMessage(), graphJob, mockConnectionState, scenarioJob, useGraphRunsPoller() (+25 more)

### Community 10 - "API Documentation"
Cohesion: 0.08
Nodes (24): 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 500 Internal Server Error, API Documentation, Authentication (+16 more)

### Community 11 - "handlers.ts"
Cohesion: 0.07
Nodes (28): msw, handlers, mockCategories, mockClusters, mockDummyWorkflowDetail, mockFiles, mockGraphRunDetails, mockGraphRuns (+20 more)

### Community 12 - "Krkn Operator Console - Development Progress"
Cohesion: 0.08
Nodes (25): API Integration, Architecture Summary, Components Created, Components Updated, Features Added, Features Added, Immediate Next Actions, Known Limitations (+17 more)

### Community 13 - "API Endpoints"
Cohesion: 0.05
Nodes (37): Access Control, Access Control, Account Features, Admin Role, Advanced User Management, API Endpoints, Audit and Compliance, Base URL (+29 more)

### Community 14 - "CloudCredentialsCard.tsx"
Cohesion: 0.09
Nodes (24): @patternfly/react-table, CloudCredentialForm(), CloudCredentialFormProps, CloudCredentialsCard(), credentialAccessLabel(), credentialsCellStyle, credentialsHeaderCellStyle, credentialsTableStyle (+16 more)

### Community 15 - "provider.ts"
Cohesion: 0.17
Nodes (13): ProviderConfigTabProps, providersApi, CreateProviderConfigResponse, GetProviderConfigResponse, ListProvidersResponse, ProviderConfigData, ProviderErrorResponse, ProviderInfo (+5 more)

### Community 16 - "ResiliencyHistoryChart.tsx"
Cohesion: 0.11
Nodes (31): ActiveTooltip, ChartDomain, CLUSTER_COLORS, formatDate(), formatDateTick(), formatDelta(), getFullDomain(), getScoreTicks() (+23 more)

### Community 17 - "GraphRunDetail.tsx"
Cohesion: 0.13
Nodes (29): ClusterScoresSection(), getLayoutedElements(), GraphRunDetail(), GraphRunDetailProps, nodeTypes, ScenarioNode(), ResiliencyScoreBox(), ResiliencyScoreBoxProps (+21 more)

### Community 18 - "UsersCard.tsx"
Cohesion: 0.14
Nodes (18): ChangePasswordForm(), ChangePasswordFormProps, UserDetails(), UserDetailsProps, UserForm(), UserFormProps, UsersCard(), UsersCardProps (+10 more)

### Community 19 - "api.ts"
Cohesion: 0.06
Nodes (37): AddGroupMemberRequest, AuthType, BaseField, BooleanField, CreateFileRequest, CreateFileResponse, DEFAULT_WORKLOAD_IMAGE_TAGS, ElasticsearchSortOrder (+29 more)

### Community 20 - "ScenarioRunDetailModal.tsx"
Cohesion: 0.12
Nodes (25): JobDiagnosticAlert(), JobDiagnosticAlertProps, ReportDownloadButton(), ReportDownloadButtonProps, mockDownloadReportHTML, mockDownloadReportPDF, mockGetReportStatus, RollbackActions() (+17 more)

### Community 21 - "JobsList.tsx"
Cohesion: 0.09
Nodes (27): anser, GRAPH_RUN_TERMINAL_PHASES, JobsList(), rollbackProgress(), RunSortColumn, toUnifiedRunItem(), UnifiedRunItem, LogLine (+19 more)

### Community 22 - "Provider Configuration API Specification"
Cohesion: 0.06
Nodes (30): 1. List Available Providers (Optional), 1. List Providers, 2. Create Config Request, 2. Get Provider Config Status, 2. Update Provider Status, 3. Create Provider Config Request, 3. Poll for Completion, 3. Update Provider Configuration (+22 more)

### Community 23 - "DynamicFormBuilder.tsx"
Cohesion: 0.19
Nodes (18): ClusterAwareField(), ClusterAwareFieldProps, DynamicFormBuilder(), ScrollableFieldGroup(), DynamicFormBuilderWithTracking(), ScrollableFieldGroupWithTracking(), renderFileBuilder(), ManagedFileField() (+10 more)

### Community 24 - "ElasticsearchDataView.tsx"
Cohesion: 0.11
Nodes (25): buildClusterConfigRows(), buildPodRecoveryData(), ClusterConfigTable(), displayValue(), ElasticsearchDataView(), FILTER_CATEGORIES, findExpectedRecoveryTime(), flattenEntries() (+17 more)

### Community 25 - "IdentityManagement"
Cohesion: 0.17
Nodes (12): AccountLoadState(), failure(), hasMapping(), IdentityManagement(), confirmAction(), confirmMapping(), loadMoreRemoteGroups(), saveMapping() (+4 more)

### Community 26 - "apiClient.ts"
Cohesion: 0.13
Nodes (21): react-icons, SaveWorkflowModal(), SaveWorkflowModalProps, buildGraph(), buildValidatedGraph(), mergeVisibleCategorySelection(), saveWorkflowModalStyles, savedWorkflow (+13 more)

### Community 27 - "ElasticsearchAlertsTab.tsx"
Cohesion: 0.15
Nodes (21): ALERT_FILTER_OPTIONS, alertSeverity(), alertSeverityColor(), AlertSortColumn, alertSummaryField(), ElasticsearchAlertsTab(), formatAlertCreatedAt(), formatAlertFields() (+13 more)

### Community 28 - "krknAiApi.ts"
Cohesion: 0.15
Nodes (18): KrknAIApiRequestOptions, KrknAIArtifactStatus, KrknAIConfigRequest, KrknAIConfigResponse, KrknAIConfigValidationOptions, KrknAIConfigValidationResponse, KrknAIDiscoveryRequest, KrknAIDiscoveryResponse (+10 more)

### Community 29 - "App.tsx"
Cohesion: 0.18
Nodes (15): App(), appMocks, renderApp(), routerState, JobsListProps, LoadingScreen(), RegistrySelector(), studioLeaveGuard (+7 more)

### Community 30 - "ScenarioDetail.tsx"
Cohesion: 0.09
Nodes (35): ClusterConflictWarning(), readFileAsBase64(), ScenarioDetail(), WizardStepConfig, WizardStepperProps, FileReference, ScenarioFileMount, ScenarioReference (+27 more)

### Community 31 - "authService"
Cohesion: 0.14
Nodes (8): AuthState, authService, AuthSession, clearAuthStorage(), emptySession(), hasLegacyAuth(), parseCookieSession(), User

### Community 32 - "react"
Cohesion: 0.09
Nodes (29): react, reactflow, NodeMetadataStep(), renderStep(), Harness(), RegistrySelectorStep(), DeletableEdge(), edgeTypes (+21 more)

### Community 33 - "ResiliencyHistoryConfigurationTooltip.tsx"
Cohesion: 0.14
Nodes (17): ConfigRows(), ConfigurationRunType, displayValue(), GraphConfiguration(), GraphNode(), ResiliencyHistoryConfigurationTooltip(), RunConfiguration, ScenarioConfiguration() (+9 more)

### Community 34 - "authService.ts"
Cohesion: 0.16
Nodes (16): AuthContextValue, { createRootMock, workerStartMock }, AUTH_STORAGE_KEY_LIST, AuthSessionRecord, readLegacySession(), readUserFromStorage(), AUTH_SESSION_STORAGE_KEY, AUTH_STORAGE_KEYS (+8 more)

### Community 35 - "Frontend Authentication Tasks - Import Guide"
Cohesion: 0.08
Nodes (24): 1. Initialize Beads (if not already done), 2. Import the Frontend Tasks, 3. Verify Import, API Reference, Documentation, Frontend Authentication Tasks - Import Guide, Need Help?, Notes (+16 more)

### Community 36 - "package.json"
Cohesion: 0.07
Nodes (26): msw, workerDirectory, name, private, type, version, dagre, eslint (+18 more)

### Community 37 - "RunDetail.tsx"
Cohesion: 0.18
Nodes (20): errorText(), isActive(), KrknAIPage(), mergeSummaryIntoRun(), phaseOf(), MetadataPanel(), MetadataPanelProps, ConfigState (+12 more)

### Community 38 - "websocketHandlers.ts"
Cohesion: 0.10
Nodes (20): enablePreviewMode(), worker, krknAiWebsocketHandlers, server, createRunsMessage(), dashboardHandler, dashboardWs, getMockLogLines() (+12 more)

### Community 39 - "websocketService"
Cohesion: 0.14
Nodes (5): websocketService, ConnectionStateHandler, ManagedConnection, MessageHandler, RawMessageHandler

### Community 40 - "ScenarioDetail.test.tsx"
Cohesion: 0.12
Nodes (16): RollbackWorkspaceWarningProps, roleState, NodeMetadataStepProps, isDnsSubdomain(), WorkspacesCard(), WorkspaceSelector(), WorkspaceSelectorProps, fetchMock (+8 more)

### Community 41 - "usePagination"
Cohesion: 0.23
Nodes (9): CategoriesTable(), CategoriesTableProps, CategoryForm(), CategoryFormModal(), CategoryFormModalProps, CategoryManagementPage(), FormModal(), FormModalProps (+1 more)

### Community 42 - "BaseApiClient"
Cohesion: 0.06
Nodes (18): createKrknAIHttpError(), KrknAIApiClient, registriesApi, RFC-1123, fetchJson(), mockFetchJson, AvailableRegistriesResponse, CreateRegistryRequest (+10 more)

### Community 43 - "StudioContext.tsx"
Cohesion: 0.15
Nodes (16): Studio(), clearAutosave(), loadAutosave(), saveAutosave(), workflow, detectCircularDependencies(), findFileMountConflicts(), normalizeCategoryNames() (+8 more)

### Community 44 - "AuthContext.tsx"
Cohesion: 0.11
Nodes (21): react-router-dom, AppRouter(), ProtectedRoute(), ProtectedRouteProps, AuthAction, AuthContext, AuthProvider(), AuthProviderProps (+13 more)

### Community 45 - "ScenarioExplorer.tsx"
Cohesion: 0.22
Nodes (20): CalculationStatus(), CancelledFitnessValue(), columns, displayValue(), formatFitness(), isBaselineScenario(), isCalculationPending(), isGenerationFinalized() (+12 more)

### Community 46 - "ScenariosList.tsx"
Cohesion: 0.17
Nodes (15): ScenariosList(), SortOption, SignatureStatusIcon(), SignatureStatusIconProps, statusDetails, ScenariosListStep(), ScenariosListStepProps, signatureState (+7 more)

### Community 47 - "components/JobsList.test.tsx"
Cohesion: 0.11
Nodes (16): defaultProps, makeScenarioJobItem(), makeSortableRunItems(), mockLoadReportStatus, mockRole, noopSet, resetJobsMock(), setMockIsLoading() (+8 more)

### Community 48 - "graphRunsApi.ts"
Cohesion: 0.09
Nodes (15): mockCreateGraphRun, mockDownloadJson, mockGetGraphRun, mockGetGraphRunConfig, mockGetScenarios, GraphRunsApiClient, fetch(), fetchJson() (+7 more)

### Community 49 - "CLAUDE.md - Project Instructions"
Cohesion: 0.10
Nodes (19): Architecture Principles, Before Committing, Before Writing Code, CLAUDE.md - Project Instructions, Code Organization & Reusability, Code Quality Standards, Communication, Critical Rules (+11 more)

### Community 50 - "RunList.tsx"
Cohesion: 0.26
Nodes (11): FitnessValue(), getClusterName(), phaseColor(), RunActionsMenu(), RunList(), dateTimeFormatter, formatDateTime(), preciseDateTimeFormatter (+3 more)

### Community 51 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, eslint, eslint-plugin-react-hooks, eslint-plugin-react-refresh, jsdom, msw, @testing-library/jest-dom, @testing-library/react (+11 more)

### Community 52 - "Deployment Scripts"
Cohesion: 0.11
Nodes (17): `build-and-push.sh`, Common Workflows, `deploy-k8s.sh`, Deployment Scripts, `dev-setup.sh`, 🔧 Development, 🐳 Docker, First Time Deployment (+9 more)

### Community 53 - "componentsApi.ts"
Cohesion: 0.18
Nodes (10): consoleComponentManifest, consoleComponentName, ComponentVersionsAccess(), ComponentVersionsCard(), ComponentVersionsModal(), ComponentVersionsModalProps, ComponentDescription, ComponentManifest (+2 more)

### Community 54 - "clusterParameterOptions.ts"
Cohesion: 0.11
Nodes (22): ClusterOptionInput(), ClusterOptionInputProps, Field(), ClusterParameterOptionsArgs, useClusterParameterOptions(), ClusterObjectMetadata, clusterOptionQueryKey(), ClusterOptionSource (+14 more)

### Community 55 - "schemaParser.ts"
Cohesion: 0.20
Nodes (14): useProviderConfigPoller(), pollConfigStatus(), FieldType, CustomSchemaField, JsonSchema, JsonSchemaProperty, flattenJsonSchemaProperties(), generateLabel() (+6 more)

### Community 56 - "VisualizeInstallCard.tsx"
Cohesion: 0.10
Nodes (21): ErrorDisplay(), StatusBadge(), VisualizeInstallCard(), VisualizeInstallForm(), VisualizeInstallFormProps, mockDashboards, mockInstances, VisualizePage() (+13 more)

### Community 57 - "components/index.ts"
Cohesion: 0.23
Nodes (11): ClusterHealthIndicator(), ClusterHealthIndicatorProps, healthStatusDetails, TargetsList(), TerminalContent(), TerminalContentProps, TerminalDrawer(), TerminalDrawerProps (+3 more)

### Community 58 - "workflowsApi.test.ts"
Cohesion: 0.16
Nodes (10): fetchJson(), mockFetchJson, WorkflowsApiClient, AvailableWorkflowsResponse, CreateWorkflowRequest, CreateWorkflowResponse, DeleteWorkflowResponse, UpdateWorkflowRequest (+2 more)

### Community 59 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+10 more)

### Community 60 - "Krkn Operator Console - Architecture"
Cohesion: 0.11
Nodes (17): Build & Deploy, Component Responsibilities, Data Flow, Development vs Production, Frontend, Initialization Flow, Krkn Operator Console - Architecture, Kubernetes Resources (+9 more)

### Community 61 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, anser, dagre, jspdf, @patternfly/patternfly, @patternfly/react-charts, @patternfly/react-core, @patternfly/react-icons (+10 more)

### Community 62 - "Krkn Operator Console - Requirements"
Cohesion: 0.11
Nodes (17): API Compatibility, Architecture, DELETE methods, Description, Description, description, Krkn Operator Console - Requirements, Notes (+9 more)

### Community 63 - "ScenarioConfigStep.tsx"
Cohesion: 0.13
Nodes (25): CategoryFormProps, DynamicFormBuilderProps, DynamicFormBuilderWithTrackingProps, SharedFileCatalog, ScenarioParameterSections(), ScenarioParameterSectionsProps, canReuseCacheEntry(), extractDefaultValues() (+17 more)

### Community 64 - "useRole"
Cohesion: 0.23
Nodes (9): AdminOnly(), AdminOnlyProps, useCategoryManagementPage(), RollbackWorkspaceWarning(), roleState, mockGroups, mockUsers, useAuth() (+1 more)

### Community 65 - "TriggerNodeEditorModal.tsx"
Cohesion: 0.17
Nodes (13): CONDITION_CONFIG_KEYS, CONDITION_TYPE_BY_FIELD, conditionFromConfig(), conditionsFromFlatValues(), isSetValue(), Props, REQUIRED_CONDITION_FIELDS, SHARED_TRIGGER_FIELDS (+5 more)

### Community 66 - "FilesTable.tsx"
Cohesion: 0.08
Nodes (41): CategoryMultiSelect(), CategoryMultiSelectProps, categories, Harness(), CategoryStripe(), CategoryStripeProps, CategoryTooltipContent(), getCategoryStripeGradient() (+33 more)

### Community 67 - "KrknAIPage.test.tsx"
Cohesion: 0.12
Nodes (11): advance(), flushReact(), mockRunResources, mocks, openWizardToConfiguration(), openWizardToPreview(), openWizardToPreviousRuns(), originalHiddenDescriptor (+3 more)

### Community 68 - "useScenarioRunDetail.test.tsx"
Cohesion: 0.07
Nodes (16): mockGetScenarioRunStatus, mockBuildResourceUrl, mockConnect, mockDisconnect, mockGetState, mockOffMessage, mockOffStateChange, mockOnMessage (+8 more)

### Community 69 - "ResiliencyHistoryPage.tsx"
Cohesion: 0.17
Nodes (12): AppliedFilters, clusterIdentity(), ClusterOption, hasHistoryData(), ResiliencyHistoryPage(), emptyHistory, mocks, multiHistory (+4 more)

### Community 70 - "studioImport.ts"
Cohesion: 0.09
Nodes (29): StudioContextType, StudioProviderProps, assertValidNodeIds(), buildStudioExport(), computeDepths(), graphNodeToStudioConfig(), isGraphMapShape(), isStudioWorkflowShape() (+21 more)

### Community 71 - "useKrknAIOrigins.ts"
Cohesion: 0.20
Nodes (11): mocks, run(), RunFixture, ChildOrigins, errorMessage(), httpStatus(), isOptionalOriginLookupFailure(), labelValue() (+3 more)

### Community 72 - "krknAiArchive.ts"
Cohesion: 0.22
Nodes (13): buildKrknAiArchiveFiles(), crc32(), CRC_TABLE, createKrknAiZipArchive(), jsonFile(), KrknAiArchiveFile, safeFileSegment(), textFile() (+5 more)

### Community 73 - "UI Style Guide"
Cohesion: 0.12
Nodes (16): Form(), 1. Buttons & Icons, 2. Loaders & States, 3. Tables, Forms & Modals, 4. Accessibility & general, Button variants, Empty state, Error state (+8 more)

### Community 74 - "index.tsx"
Cohesion: 0.23
Nodes (11): Handlers, makeHandlers(), renderSidebar(), AppSidebar(), AppSidebarProps, SidebarPFNav(), SIDEBAR_EXPANDED_WIDTH, SIDEBAR_RAIL_WIDTH (+3 more)

### Community 75 - "krknAiWebsocketHandlers.ts"
Cohesion: 0.28
Nodes (11): getPreviewAiRun(), listPreviewAiChildren(), childLogsHandler, childLogsWs, initialLines(), LogSocket, orchestratorLogsHandler, orchestratorLogsWs (+3 more)

### Community 76 - "targetAvailability.ts"
Cohesion: 0.29
Nodes (10): findDiscoveredCluster(), formatClusterCheckedAt(), isClusterUnavailable(), normalizeClusterApiUrl(), Discovered, describeDiscoveredCluster(), describeTargetAvailability(), notDiscoveredDetail() (+2 more)

### Community 77 - "ScenarioHealthCharts.tsx"
Cohesion: 0.29
Nodes (12): colors, formatNumber(), MeasuredSample, measurementDetails(), MeasurementField, measurementFields(), MeasurementTooltip(), OutcomeMeasurement() (+4 more)

### Community 78 - "ClusterMultiSelector.tsx"
Cohesion: 0.24
Nodes (11): ClusterMultiSelector(), ClusterMultiSelectorProps, clusters, renderSelector(), ClusterOfflineIndicator(), ClusterOfflineIndicatorProps, formatCheckedAt(), ClusterOption (+3 more)

### Community 79 - "useNotifications"
Cohesion: 0.17
Nodes (19): LoadWorkflowSelect(), RunWorkflowModal(), renderModal(), signatureState, signedNode, triggerNode, unsignedNode, SaveWorkflowConfirmModal() (+11 more)

### Community 80 - "TargetsList.tsx"
Cohesion: 0.16
Nodes (14): Action, ClusterPermissionsTableProps, encodeBase64(), TargetForm(), TargetFormProps, availabilityLabels, transformDiscoveredClusters(), UseClusterDiscoveryResult (+6 more)

### Community 82 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, build, build:preview, dev, dev:preview, lint, preview, test (+4 more)

### Community 83 - "KrknOperatorTarget CRUD API - Frontend Requirements"
Cohesion: 0.17
Nodes (12): 🔐 Best Practices, Complete Test Flow, 🔒 Credentials Handling, Endpoints Overview, Example React Hook, Form Validation Example, Frontend Implementation Guide, KrknOperatorTarget CRUD API - Frontend Requirements (+4 more)

### Community 84 - "config.ts"
Cohesion: 0.12
Nodes (12): config, BackupDownloadOptions, BackupDownloadResponse, BackupDownloadResult, backupRestoreApi, BackupStorage, BackupStorageStatus, isEncryptedArchive() (+4 more)

### Community 85 - "KrknAIRunResource"
Cohesion: 0.19
Nodes (14): CreateRunProps, RunDetailProps, KrknAIRunListEntry, RunListProps, ScenarioExplorerProps, KrknAiArchiveSnapshot, PreviewKrknAIRun, RunState (+6 more)

### Community 86 - "Login.tsx"
Cohesion: 0.26
Nodes (6): useCooldown(), Login(), toRouterRelativeReturnUrl(), renderLogin(), renderLogin(), LoginProvider

### Community 87 - "useWebSocket.test.tsx"
Cohesion: 0.17
Nodes (11): mockConnect, mockDisconnect, mockGetState, mockOffMessage, mockOffRawMessage, mockOffStateChange, mockOnMessage, mockOnRawMessage (+3 more)

### Community 89 - "terminalValidation.ts"
Cohesion: 0.29
Nodes (10): ALLOWED_COMMANDS, BLOCKED_COMMANDS, BLOCKED_FLAGS, findBlockedFlag(), getAllowedCommands(), hasStreamingFlags(), isWriteCommand(), parseCommand() (+2 more)

### Community 90 - "KrknAIRunSummary"
Cohesion: 0.38
Nodes (8): ResultsDownloadButton(), ResultsDownloadButtonProps, completeSummary, useKrknAIResultsDownload(), UseKrknAIResultsDownloadOptions, krknAiApi, KrknAIRunPhase, KrknAIRunSummary

### Community 91 - "Completed Tasks"
Cohesion: 0.15
Nodes (11): Completed Tasks, Phase 10: Documentation ✅, Phase 1: Project Setup ✅, Phase 3: State Management ✅, Phase 4: Custom Hooks ✅, Phase 5: UI Components (PatternFly) ✅, Phase 6: Main Application ✅, Phase 7: Containerization ✅ (+3 more)

### Community 92 - "UserManagement.test.tsx"
Cohesion: 0.18
Nodes (10): mockAuthState, mockCreateUser, mockDeleteUser, mockGetUser, mockIsAdmin, mockListGroups, mockListUsers, mockShowError (+2 more)

### Community 93 - "BackupRestoreCard.tsx"
Cohesion: 0.24
Nodes (9): ArchiveType, BackupRestoreCard(), formatBytes(), getArchiveType(), isValidRemoteUploadUrl(), mockShowError, mockShowSuccess, mockShowWarning (+1 more)

### Community 94 - "mockServiceWorker.js"
Cohesion: 0.36
Nodes (8): activeClientIds, getResponse(), handleRequest(), IS_MOCKED_RESPONSE, resolveMainClient(), respondWithMock(), sendToClient(), serializeRequest()

### Community 95 - "Development"
Cohesion: 0.20
Nodes (9): Development, Environment Variables, Krkn-AI run integration, krkn-operator-console, License, Mock development and PR previews, Other Commands, Prerequisites (+1 more)

### Community 96 - "Functional Requirements"
Cohesion: 0.20
Nodes (10): 10. Future Enhancements (Out of Scope for MVP), 1. Application Initialization Workflow, 4. State Management, 5. Configuration, 8.1 Project Structure, 8.2 Development Commands, 8. Development Workflow, API Service Client (+2 more)

### Community 98 - "4. Update Target"
Cohesion: 0.22
Nodes (9): 400 Bad Request, 404 Not Found, 4. Update Target, 500 Internal Server Error, Error Responses, Example Request, Path Parameters, Request Body (+1 more)

### Community 99 - "operatorApi.ts"
Cohesion: 0.08
Nodes (22): ScenarioDetailProps, RegistrySelectorStepProps, mocks, useRollbackAvailability(), UseScenariosFetchResult, operatorApi, mockFetch, mockFetch (+14 more)

### Community 100 - "IdentityManagement.tsx"
Cohesion: 0.26
Nodes (10): emptyProvider, PendingIdentityAction, ProviderForm, IdentityBlock, IdentityProvider, IdentityProviderInput, IdentityUserPage, RemoteGroup (+2 more)

### Community 101 - "REQUIREMENTS.md"
Cohesion: 0.25
Nodes (7): Adding graphics, API Definition, Description, jobs and pod deletion, jobs list refactoring, KrknTarget CRUD, Multiple targets refactoring

### Community 102 - "1. Create Target"
Cohesion: 0.25
Nodes (8): 1. Create Target, Example 1: Create with Kubeconfig, Example 2: Create with Token, Example 3: Create with Credentials, Example Requests, Request Body, Success Response, Validation Rules

### Community 103 - "5. Delete Target"
Cohesion: 0.25
Nodes (8): 400 Bad Request, 404 Not Found, 500 Internal Server Error, 5. Delete Target, Error Responses, Example Request, Path Parameters, Success Response

### Community 104 - "AppContext.tsx"
Cohesion: 0.26
Nodes (8): AppContext, AppContextType, AppProviderProps, initialState, renderWithProvider(), StateReader(), AppAction, AppState

### Community 105 - "RunCategoryActions.test.tsx"
Cohesion: 0.12
Nodes (14): categories, defaultProps, mockClosePreview, mockHandleDownload, mockHandlePreview, mockLoad, MockReportReturn, mockRetry (+6 more)

### Community 106 - "signatureVerificationApi.ts"
Cohesion: 0.27
Nodes (5): signatureVerificationApi, fetchJson(), mockFetchJson, SignatureVerificationSettingsRequest, SignatureVerificationSettingsResponse

### Community 107 - "compilerOptions"
Cohesion: 0.25
Nodes (7): compilerOptions, allowSyntheticDefaultImports, composite, module, moduleResolution, skipLibCheck, include

### Community 108 - "2. List Targets"
Cohesion: 0.29
Nodes (7): 2. List Targets, 500 Internal Server Error, Error Response, Example Request, Request, Response Fields, Success Response

### Community 109 - "3. Get Target by UUID"
Cohesion: 0.29
Nodes (7): 3. Get Target by UUID, 400 Bad Request - Missing UUID, 404 Not Found, Error Responses, Example Request, Path Parameters, Success Response

### Community 110 - "Error Responses"
Cohesion: 0.29
Nodes (7): 400 Bad Request - Invalid SecretType, 400 Bad Request - Missing Credentials, 400 Bad Request - Missing Required Field, 409 Conflict - Duplicate API URL, 409 Conflict - Duplicate Cluster Name, 500 Internal Server Error, Error Responses

### Community 111 - "FAQ"
Cohesion: 0.29
Nodes (7): FAQ, Q: Can I have multiple targets pointing to the same cluster?, Q: Can I update just the cluster name without changing credentials?, Q: How do I encode a kubeconfig file to base64?, Q: How do I know if a target is ready to use?, Q: What happens to the Secret when I delete a target?, Q: What is the UUID used for?

### Community 112 - "krknAiHandlers.ts"
Cohesion: 0.24
Nodes (9): clustersField(), JsonRecord, krknAiHandlers, record(), registryContextField(), requestBody(), stringField(), getPreviewAiConfigFile() (+1 more)

### Community 113 - "Agent Instructions"
Cohesion: 0.33
Nodes (5): Agent Instructions, graphify, Landing the Plane (Session Completion), Quick Reference, UI Conventions

### Community 115 - "FitnessChart.tsx"
Cohesion: 0.53
Nodes (5): FitnessChart(), FitnessChartProps, formatFitness(), getExpandedDomain(), KrknAIFitnessProgression

### Community 116 - "2. API Endpoints Integration"
Cohesion: 0.40
Nodes (5): 2. API Endpoints Integration, GET /clusters, GET /nodes (Optional - for future enhancement), GET /targets/{UUID}, POST /targets

### Community 117 - "6. Non-Functional Requirements"
Cohesion: 0.40
Nodes (5): 6.1 Performance, 6.2 Accessibility, 6.3 Error Resilience, 6.4 Browser Support, 6. Non-Functional Requirements

### Community 118 - "description"
Cohesion: 0.40
Nodes (5): description, job deletion, job logs, job status, scenarios/run

### Community 119 - "LoadWorkflowSelect.test.tsx"
Cohesion: 0.40
Nodes (4): defaultContext, mockLoadWorkflow, mockShowError, mockShowSuccess

### Community 120 - "Registry Management Endpoints"
Cohesion: 0.22
Nodes (8): Create Registry (Admin), Delete Registry (Admin), Get Available Registries (User), Get Registry (Admin), List Registries (Admin), Registry Management Endpoints, Update Registry (Admin), Keycloak OIDC console test

### Community 121 - "allowScripts"
Cohesion: 0.50
Nodes (4): allowScripts, esbuild@0.21.5, esbuild@0.28.2, fsevents@2.3.3

### Community 122 - "3. UI Components"
Cohesion: 0.50
Nodes (4): 3.1 Loading Screen / Poller Component, 3.2 Cluster Selector Component, 3.3 Error Handling Component, 3. UI Components

### Community 123 - "7. Deployment"
Cohesion: 0.50
Nodes (4): 7.1 Docker Container, 7.2 Nginx Configuration, 7.3 Kubernetes Deployment, 7. Deployment

### Community 124 - "9. Testing Requirements"
Cohesion: 0.50
Nodes (4): 9.1 Unit Tests, 9.2 Integration Tests, 9.3 E2E Tests (Optional), 9. Testing Requirements

### Community 125 - "AddMembersModal.tsx"
Cohesion: 0.38
Nodes (5): AddMembersModal(), AddMembersModalProps, ViewGroupMembersModal(), ViewGroupMembersModalProps, GroupMemberDetails

### Community 128 - "useActiveRunsPoller.test.tsx"
Cohesion: 0.20
Nodes (9): mockBuildResourceUrl, mockConnect, mockDisconnect, mockGetState, mockOffMessage, mockOffStateChange, mockOnMessage, mockOnStateChange (+1 more)

### Community 129 - "JobStatsSummary.tsx"
Cohesion: 0.36
Nodes (5): JobStatsSummary(), JobStatsSummaryProps, StatCardId, statCards, JobStatsSummary

### Community 130 - "RollbackAvailability"
Cohesion: 0.36
Nodes (4): parseRollbackAvailability(), rollbackStates, ROLLBACK_STATES, RollbackAvailability

### Community 132 - "User Management Endpoints"
Cohesion: 0.29
Nodes (6): Create User, Delete User, Get User, List Users, Update User, User Management Endpoints

### Community 140 - "components/TargetsList.test.tsx"
Cohesion: 0.29
Nodes (4): configuredTarget, mockStartDiscovery, mockUseClusterDiscovery, renderWithTargets()

### Community 141 - "ResiliencyScoreModal.tsx"
Cohesion: 0.60
Nodes (3): ResiliencyScoreModal(), ResiliencyScoreModalProps, ResiliencyScoreConfig

## Knowledge Gaps
- **17 isolated node(s):** `@patternfly/patternfly`, `@patternfly/react-styles`, `@types/dagre`, `victory`, `@types/react` (+12 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1031 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `CreateRun.tsx`, `OperatorApiClient`, `JobStatsSummary.tsx`, `useActiveRunsPoller.test.tsx`, `Settings.tsx`, `groupsApi.ts`, `krknAiState.ts`, `RollbackAvailability`, `elasticsearchApi.ts`, `websocket.ts`, `handlers.ts`, `components/TargetsList.test.tsx`, `ResiliencyScoreModal.tsx`, `CloudCredentialsCard.tsx`, `ResiliencyHistoryChart.tsx`, `GraphRunDetail.tsx`, `UsersCard.tsx`, `ScenarioRunDetailModal.tsx`, `JobsList.tsx`, `DynamicFormBuilder.tsx`, `apiClient.ts`, `ElasticsearchAlertsTab.tsx`, `App.tsx`, `ScenarioDetail.tsx`, `react`, `ResiliencyHistoryConfigurationTooltip.tsx`, `authService.ts`, `package.json`, `websocketHandlers.ts`, `ScenarioDetail.test.tsx`, `usePagination`, `BaseApiClient`, `StudioContext.tsx`, `AuthContext.tsx`, `ScenariosList.tsx`, `components/JobsList.test.tsx`, `graphRunsApi.ts`, `componentsApi.ts`, `clusterParameterOptions.ts`, `schemaParser.ts`, `VisualizeInstallCard.tsx`, `components/index.ts`, `workflowsApi.test.ts`, `ScenarioConfigStep.tsx`, `useRole`, `TriggerNodeEditorModal.tsx`, `FilesTable.tsx`, `KrknAIPage.test.tsx`, `useScenarioRunDetail.test.tsx`, `ResiliencyHistoryPage.tsx`, `studioImport.ts`, `useKrknAIOrigins.ts`, `krknAiArchive.ts`, `index.tsx`, `targetAvailability.ts`, `ClusterMultiSelector.tsx`, `useNotifications`, `TargetsList.tsx`, `MockWebSocket`, `config.ts`, `Login.tsx`, `useWebSocket.test.tsx`, `identityApi`, `terminalValidation.ts`, `KrknAIRunSummary`, `UserManagement.test.tsx`, `BackupRestoreCard.tsx`, `useClusterDiscovery.test.tsx`, `operatorApi.ts`, `AppContext.tsx`, `RunCategoryActions.test.tsx`, `signatureVerificationApi.ts`, `FileForm.test.tsx`, `LoadWorkflowSelect.test.tsx`, `AddMembersModal.tsx`, `setup.ts`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **What connects `@patternfly/patternfly`, `@patternfly/react-styles`, `@types/dagre` to the rest of the system?**
  _17 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `CreateRun.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06682692307692308 - nodes in this community are weakly interconnected._
- **Why does `CreateTargetRequest` connect `VisualizeInstallCard.tsx` to `TargetsList.tsx`, `4. Update Target`, `api.ts`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Should `OperatorApiClient` be split into smaller, more focused modules?**
  _Cohesion score 0.04612159329140461 - nodes in this community are weakly interconnected._
- **Why does `Request Body` connect `4. Update Target` to `VisualizeInstallCard.tsx`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Should `@patternfly/react-core` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._