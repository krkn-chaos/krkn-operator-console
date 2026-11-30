# Graph Report - krkn-operator-console-dex-worktree  (2026-11-30)

## Corpus Check
- 413 files · ~330,702 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 29 file(s) not represented in the graph (top: .css 16, (none) 7, .jsonl 2)

## Summary
- 2597 nodes · 7037 edges · 150 communities (136 shown, 14 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 69 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b95cc9dc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- CreateRun.tsx
- operatorApi.ts
- ClusterMultiSelector.tsx
- krknAiState.ts
- Settings.tsx
- groupsApi.ts
- resiliencyHistoryReport.ts
- vitest
- elasticsearchApi.ts
- websocketService.ts
- API Documentation
- handlers.ts
- Completed Tasks
- API Endpoints
- cloudCredentialsApi.ts
- provider.ts
- ResiliencyHistoryChart.tsx
- GraphRunDetail.tsx
- UsersCard.tsx
- api.ts
- RunCategoryActions.tsx
- ScenarioRunDetailModal.tsx
- Provider Configuration API Specification
- DynamicFormBuilder.tsx
- ElasticsearchDataView.tsx
- IdentityManagement
- @patternfly/react-icons
- ElasticsearchAlertsTab.tsx
- krknAiApi.ts
- App.tsx
- cloudProviderUtils.ts
- authService
- StudioCanvas.tsx
- ResiliencyHistoryConfigurationTooltip.tsx
- authService.ts
- Frontend Authentication Tasks - Import Guide
- package.json
- RunDetail.tsx
- websocketHandlers.ts
- websocketService
- WorkspacesCard.tsx
- FilesTable.tsx
- registriesApi.ts
- StudioContext.tsx
- Login.tsx
- ScenarioExplorer.tsx
- react
- components/JobsList.test.tsx
- graphRunsApi.ts
- CLAUDE.md - Project Instructions
- RunList.tsx
- devDependencies
- Deployment Scripts
- componentsApi.ts
- GraphRunDetail.test.tsx
- Studio/index.ts
- BaseApiClient
- KrknAIApiClient
- workflowsApi.ts
- compilerOptions
- Krkn Operator Console - Architecture
- dependencies
- Krkn Operator Console - Requirements
- ScenarioConfigStep.tsx
- AuthContext.tsx
- apiClient.ts
- FileForm.tsx
- KrknAIPage.test.tsx
- useScenarioRunsPoller.ts
- ResiliencyHistoryPage.tsx
- studioImport.ts
- useKrknAIOrigins.ts
- krknAiArchive.ts
- UI Style Guide
- index.tsx
- krknAiWebsocketHandlers.ts
- JobsList.tsx
- ScenarioHealthCharts.tsx
- useReportActions.ts
- useNotifications
- TargetsList.tsx
- MockWebSocket
- scripts
- KrknOperatorTarget CRUD API - Frontend Requirements
- BackupRestoreCard.tsx
- CategoryResponse
- CloudCredentialsCard.tsx
- useWebSocket.ts
- identityApi
- terminalValidation.ts
- IdentityManagement.tsx
- StudioWorkflow
- UserManagement.test.tsx
- useScenarioRunDetail.test.tsx
- mockServiceWorker.js
- Development
- Functional Requirements
- @patternfly/react-core
- 4. Update Target
- ScenariosRequest
- AppContext.test.tsx
- REQUIREMENTS.md
- 1. Create Target
- 5. Delete Target
- AppContext.tsx
- __tests__/RunCategoryActions.test.tsx
- services/index.ts
- compilerOptions
- 2. List Targets
- 3. Get Target by UUID
- Error Responses
- FAQ
- ScenarioDetail.tsx
- Agent Instructions
- FileForm.test.tsx
- FitnessChart.tsx
- 2. API Endpoints Integration
- 6. Non-Functional Requirements
- description
- LoadWorkflowSelect.test.tsx
- schemaParser.ts
- allowScripts
- 3. UI Components
- 7. Deployment
- 9. Testing Requirements
- EditGroupModal.tsx
- setup.ts
- TARGET_PROVIDER_CONFIG_SPEC.md
- krknAiHandlers.ts
- Registry Management Endpoints
- LogViewer.tsx
- vite-env.d.ts
- msw
- build-and-push.sh
- deploy-k8s.sh
- dev-setup.sh
- logs.sh
- test-local-docker.sh
- undeploy-k8s.sh
- useActiveRunsPoller.test.tsx
- ActiveRunsSummary.tsx
- ResiliencyScoreTooltip.tsx
- config.ts
- User Management Endpoints
- ResiliencyScoreBox.tsx
- useKrknAIOrigins.test.ts
- fieldUtils.ts
- main.tsx
- Best Practices

## God Nodes (most connected - your core abstractions)
1. `vitest` - 161 edges
2. `react` - 129 edges
3. `@patternfly/react-core` - 115 edges
4. `@testing-library/react` - 112 edges
5. `operatorApi` - 80 edges
6. `useNotifications()` - 73 edges
7. `@patternfly/react-icons` - 71 edges
8. `@testing-library/user-event` - 67 edges
9. `OperatorApiClient` - 49 edges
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

## Communities (150 total, 14 thin omitted)

### Community 0 - "CreateRun.tsx"
Cohesion: 0.06
Nodes (57): yaml, ClusterComponentsEditor(), ClusterComponentsEditorProps, ComponentLocation, NamespaceComponent, withDisabledFlag(), withNamespaceDisabled(), componentData() (+49 more)

### Community 1 - "operatorApi.ts"
Cohesion: 0.05
Nodes (28): FileSelectorProps, mockAvailableFiles, ResiliencyScoreModal(), ResiliencyScoreModalProps, OperatorApiClient, mockFetch, AvailableCommandsResponse, AvailableFilesResponse (+20 more)

### Community 2 - "ClusterMultiSelector.tsx"
Cohesion: 0.20
Nodes (13): ClusterHealthIndicator(), ClusterHealthIndicatorProps, healthStatusDetails, ClusterMultiSelector(), ClusterMultiSelectorProps, clusters, renderSelector(), ClusterOption (+5 more)

### Community 3 - "krknAiState.ts"
Cohesion: 0.12
Nodes (35): buildState(), capturePartialMeasurements(), clone(), commitScenario(), configFiles, configs, createPreviewAiRun(), deletePreviewAiRun() (+27 more)

### Community 4 - "Settings.tsx"
Cohesion: 0.25
Nodes (10): AdminOnly(), AdminOnlyProps, useCategoryManagementPage(), ProviderConfigTab(), RegistriesCard(), Settings(), SignatureVerificationSettings(), UserManagement() (+2 more)

### Community 5 - "groupsApi.ts"
Cohesion: 0.17
Nodes (10): AddMembersModalProps, groupsApi, AddGroupMemberRequest, CreateGroupRequest, GroupMemberDetails, GroupMemberOperationResponse, GroupOperationResponse, ListGroupMembersResponse (+2 more)

### Community 6 - "resiliencyHistoryReport.ts"
Cohesion: 0.13
Nodes (44): jspdf, addPageFooters(), buildResiliencyHistoryPdf(), buildSnapshotRows(), clusterDisplayName(), collectConfigurations(), COLORS, ConfigurationRunType (+36 more)

### Community 7 - "vitest"
Cohesion: 0.07
Nodes (22): @testing-library/react, @testing-library/user-event, vitest, appMocks, groupsResponse, mockCredentials, filesResponse, defaultProps (+14 more)

### Community 8 - "elasticsearchApi.ts"
Cohesion: 0.10
Nodes (21): ElasticsearchAlertsTabProps, configEntryCellStyle, ElasticsearchConfigForm(), ElasticsearchConfigFormProps, ElasticsearchConfigsCard(), groupIdentifier(), mockAlertsResult, mockConfigs (+13 more)

### Community 9 - "websocketService.ts"
Cohesion: 0.13
Nodes (13): mockConnectionState, mockDispatch, mockGraphRuns, sendWsMessage(), graphJob, mockConnectionState, scenarioJob, DEFAULT_OPTIONS (+5 more)

### Community 10 - "API Documentation"
Cohesion: 0.11
Nodes (17): 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 500 Internal Server Error, API Documentation, Authentication (+9 more)

### Community 11 - "handlers.ts"
Cohesion: 0.07
Nodes (28): msw, handlers, mockCategories, mockClusters, mockDummyWorkflowDetail, mockFiles, mockGraphRunDetails, mockGraphRuns (+20 more)

### Community 12 - "Completed Tasks"
Cohesion: 0.05
Nodes (35): API Integration, Architecture Summary, Completed Tasks, Components Created, Components Updated, Features Added, Features Added, Immediate Next Actions (+27 more)

### Community 13 - "API Endpoints"
Cohesion: 0.05
Nodes (37): Access Control, Access Control, Account Features, Admin Role, Advanced User Management, API Endpoints, Audit and Compliance, Base URL (+29 more)

### Community 14 - "cloudCredentialsApi.ts"
Cohesion: 0.17
Nodes (10): CloudCredentialFormProps, cloudCredentialsApi, fetchJson(), mockFetchJson, CloudCredential, CloudCredentialOperationResponse, CloudCredentialProvider, CreateCloudCredentialRequest (+2 more)

### Community 15 - "provider.ts"
Cohesion: 0.18
Nodes (10): providersApi, CreateProviderConfigResponse, GetProviderConfigResponse, ListProvidersResponse, ProviderConfigData, ProviderErrorResponse, SubmitProviderConfigRequest, SubmitProviderConfigResponse (+2 more)

### Community 16 - "ResiliencyHistoryChart.tsx"
Cohesion: 0.11
Nodes (31): ActiveTooltip, ChartDomain, CLUSTER_COLORS, formatDate(), formatDateTick(), formatDelta(), getFullDomain(), getScoreTicks() (+23 more)

### Community 17 - "GraphRunDetail.tsx"
Cohesion: 0.31
Nodes (8): ClusterScoresSection(), getLayoutedElements(), GraphRunDetail(), GraphRunDetailProps, nodeTypes, ScenarioNode(), downloadJson(), getScoreLevel()

### Community 18 - "UsersCard.tsx"
Cohesion: 0.12
Nodes (21): ChangePasswordForm(), ChangePasswordFormProps, mockGroups, mockUsers, UserDetails(), UserDetailsProps, UserForm(), UserFormProps (+13 more)

### Community 19 - "api.ts"
Cohesion: 0.06
Nodes (34): BaseField, BooleanField, CreateFileRequest, CreateFileResponse, DEFAULT_WORKLOAD_IMAGE_TAGS, ErrorResponse, ErrorType, FileBase64Field (+26 more)

### Community 20 - "RunCategoryActions.tsx"
Cohesion: 0.11
Nodes (23): RollbackActions(), RollbackActionsProps, canExecuteRollback(), RollbackAttempt, RollbackConfirmation(), RollbackMenuAction(), RollbackMenuActionProps, job (+15 more)

### Community 21 - "ScenarioRunDetailModal.tsx"
Cohesion: 0.12
Nodes (18): JobDiagnosticAlert(), JobDiagnosticAlertProps, LogViewer(), formatTimestamp(), NodeDetailModal(), NodeDetailModalProps, ReportDownloadButton(), ReportDownloadButtonProps (+10 more)

### Community 22 - "Provider Configuration API Specification"
Cohesion: 0.06
Nodes (30): 1. List Available Providers (Optional), 1. List Providers, 2. Create Config Request, 2. Get Provider Config Status, 2. Update Provider Status, 3. Create Provider Config Request, 3. Poll for Completion, 3. Update Provider Configuration (+22 more)

### Community 23 - "DynamicFormBuilder.tsx"
Cohesion: 0.18
Nodes (15): DynamicFormBuilder(), DynamicFormBuilderProps, ScrollableFieldGroup(), DynamicFormBuilderWithTracking(), DynamicFormBuilderWithTrackingProps, ScrollableFieldGroupWithTracking(), ScenarioParameterSectionsProps, ScenarioConfigStepProps (+7 more)

### Community 24 - "ElasticsearchDataView.tsx"
Cohesion: 0.10
Nodes (28): buildClusterConfigRows(), buildPodRecoveryData(), ClusterConfigTable(), displayValue(), ElasticsearchDataView(), FILTER_CATEGORIES, findExpectedRecoveryTime(), flattenEntries() (+20 more)

### Community 25 - "IdentityManagement"
Cohesion: 0.18
Nodes (13): AccountLoadState(), failure(), groupDiscoveryMode(), hasMapping(), IdentityManagement(), confirmAction(), confirmMapping(), loadMoreRemoteGroups() (+5 more)

### Community 26 - "@patternfly/react-icons"
Cohesion: 0.20
Nodes (11): @patternfly/react-icons, AddMembersModal(), ClusterConflictWarningProps, EditGroupModal(), ErrorDisplayProps, GroupsCard(), GroupsCardProps, ProtectedRouteProps (+3 more)

### Community 27 - "ElasticsearchAlertsTab.tsx"
Cohesion: 0.13
Nodes (23): ALERT_FILTER_OPTIONS, alertSeverity(), alertSeverityColor(), AlertSortColumn, alertSummaryField(), ElasticsearchAlertsTab(), formatAlertCreatedAt(), formatAlertFields() (+15 more)

### Community 28 - "krknAiApi.ts"
Cohesion: 0.11
Nodes (26): RunDetailProps, ScenarioExplorerProps, KrknAiArchiveSnapshot, PreviewKrknAIRun, KrknAIApiRequestOptions, KrknAIArtifactStatus, KrknAIConfigRequest, KrknAIConfigResponse (+18 more)

### Community 29 - "App.tsx"
Cohesion: 0.15
Nodes (19): Phase 4: Custom Hooks ✅, App(), JobsList(), JobsListProps, LoadingScreen(), RegistrySelector(), studioLeaveGuard, useAppContext() (+11 more)

### Community 30 - "cloudProviderUtils.ts"
Cohesion: 0.18
Nodes (14): CLOUD_DISABLED_FIELDS, CLOUD_ENV_VAR_PREFIXES, CLOUD_TYPE_DESCRIPTION_TAGS, CLOUD_TYPE_FIELD_MATCHERS, descriptionMatchesCloudType(), EnumLikeField, fieldMatchesCloudType(), filterFieldsByCloudType() (+6 more)

### Community 31 - "authService"
Cohesion: 0.15
Nodes (7): AuthState, authService, AuthSession, clearAuthStorage(), emptySession(), parseCookieSession(), User

### Community 32 - "StudioCanvas.tsx"
Cohesion: 0.15
Nodes (15): reactflow, DeletableEdge(), edgeTypes, nodeTypes, StudioCanvas(), StudioCanvasProps, StudioNode(), formatValue() (+7 more)

### Community 33 - "ResiliencyHistoryConfigurationTooltip.tsx"
Cohesion: 0.13
Nodes (19): ConfigRows(), ConfigurationRunType, displayValue(), GraphConfiguration(), GraphNode(), ResiliencyHistoryConfigurationTooltip(), RunConfiguration, ScenarioConfiguration() (+11 more)

### Community 34 - "authService.ts"
Cohesion: 0.17
Nodes (16): AuthContextValue, { createRootMock, workerStartMock }, AUTH_STORAGE_KEY_LIST, AuthSessionRecord, hasLegacyAuth(), readLegacySession(), readUserFromStorage(), AUTH_SESSION_STORAGE_KEY (+8 more)

### Community 35 - "Frontend Authentication Tasks - Import Guide"
Cohesion: 0.08
Nodes (24): 1. Initialize Beads (if not already done), 2. Import the Frontend Tasks, 3. Verify Import, API Reference, Documentation, Frontend Authentication Tasks - Import Guide, Need Help?, Notes (+16 more)

### Community 36 - "package.json"
Cohesion: 0.08
Nodes (23): name, private, type, version, dagre, eslint, eslint-plugin-react-hooks, eslint-plugin-react-refresh (+15 more)

### Community 37 - "RunDetail.tsx"
Cohesion: 0.17
Nodes (23): errorText(), isActive(), KrknAIPage(), mergeSummaryIntoRun(), phaseOf(), MetadataPanel(), MetadataPanelProps, ConfigState (+15 more)

### Community 38 - "websocketHandlers.ts"
Cohesion: 0.10
Nodes (19): krknAiWebsocketHandlers, server, server, createRunsMessage(), dashboardHandler, dashboardWs, getMockLogLines(), graphrunsHandler (+11 more)

### Community 39 - "websocketService"
Cohesion: 0.14
Nodes (6): websocketService, ClientMessage, ConnectionStateHandler, ManagedConnection, MessageHandler, WebSocketConnectionOptions

### Community 40 - "WorkspacesCard.tsx"
Cohesion: 0.15
Nodes (13): NodeMetadataStepProps, isDnsSubdomain(), sample, WorkspacesCard(), WorkspaceSelector(), WorkspaceSelectorProps, fetchMock, workspacesApi (+5 more)

### Community 41 - "FilesTable.tsx"
Cohesion: 0.16
Nodes (15): @patternfly/react-table, CategoriesTable(), CategoriesTableProps, CategoryForm(), CategoryFormModal(), CategoryFormModalProps, CategoryManagementPage(), canModifyFile() (+7 more)

### Community 42 - "registriesApi.ts"
Cohesion: 0.13
Nodes (16): RegistryFormProps, RFC-1123, RegistrySelectorStepProps, registriesApi, RFC-1123, fetchJson(), mockFetchJson, AuthType (+8 more)

### Community 43 - "StudioContext.tsx"
Cohesion: 0.12
Nodes (18): Studio(), clearAutosave(), loadAutosave(), saveAutosave(), workflow, detectCircularDependencies(), normalizeCategoryNames(), SavedWorkflowMetadata (+10 more)

### Community 44 - "Login.tsx"
Cohesion: 0.17
Nodes (12): react-router-dom, AppRouter(), useCooldown(), Login(), toRouterRelativeReturnUrl(), Register(), RegistrationCheck(), renderLogin() (+4 more)

### Community 45 - "ScenarioExplorer.tsx"
Cohesion: 0.22
Nodes (20): CalculationStatus(), CancelledFitnessValue(), columns, displayValue(), formatFitness(), isBaselineScenario(), isCalculationPending(), isGenerationFinalized() (+12 more)

### Community 46 - "react"
Cohesion: 0.22
Nodes (12): react, ScenariosList(), SortOption, SignatureStatusIcon(), SignatureStatusIconProps, statusDetails, ScenariosListStep(), useSignatureVerification() (+4 more)

### Community 47 - "components/JobsList.test.tsx"
Cohesion: 0.11
Nodes (15): defaultProps, noopSet, resetJobsMock(), setMockIsLoading(), setMockJobs(), setMockPagination(), setMockSnapshotVersion(), setMockStats() (+7 more)

### Community 48 - "graphRunsApi.ts"
Cohesion: 0.16
Nodes (9): GraphRunsApiClient, fetch(), fetchJson(), mockFetch, mockFetchJson, GraphRunDetail, GraphRunListItem, GraphScenarioNode (+1 more)

### Community 49 - "CLAUDE.md - Project Instructions"
Cohesion: 0.10
Nodes (19): Architecture Principles, Before Committing, Before Writing Code, CLAUDE.md - Project Instructions, Code Organization & Reusability, Code Quality Standards, Communication, Critical Rules (+11 more)

### Community 50 - "RunList.tsx"
Cohesion: 0.15
Nodes (19): FitnessValue(), ResultsDownloadButton(), ResultsDownloadButtonProps, completeSummary, getClusterName(), KrknAIRunListEntry, phaseColor(), RunActionsMenu() (+11 more)

### Community 51 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, eslint, eslint-plugin-react-hooks, eslint-plugin-react-refresh, jsdom, msw, @testing-library/jest-dom, @testing-library/react (+11 more)

### Community 52 - "Deployment Scripts"
Cohesion: 0.11
Nodes (17): `build-and-push.sh`, Common Workflows, `deploy-k8s.sh`, Deployment Scripts, `dev-setup.sh`, 🔧 Development, 🐳 Docker, First Time Deployment (+9 more)

### Community 53 - "componentsApi.ts"
Cohesion: 0.18
Nodes (10): consoleComponentManifest, consoleComponentName, ComponentVersionsAccess(), ComponentVersionsCard(), ComponentVersionsModal(), ComponentVersionsModalProps, ComponentDescription, ComponentManifest (+2 more)

### Community 54 - "GraphRunDetail.test.tsx"
Cohesion: 0.15
Nodes (5): mockCreateGraphRun, mockDownloadJson, mockGetGraphRun, mockGetGraphRunConfig, mockGetScenarios

### Community 55 - "Studio/index.ts"
Cohesion: 0.15
Nodes (14): NodeMetadataStep(), RegistrySelectorStep(), StudioNodeEditorModal, StudioNodeEditorModalComponent(), StudioNodeEditorModalProps, renderEditor(), scenarioConfigMockState, StudioRecoveryModal() (+6 more)

### Community 56 - "BaseApiClient"
Cohesion: 0.12
Nodes (18): ErrorDisplay(), StatusBadge(), VisualizeInstallCard(), VisualizeInstallForm(), VisualizeInstallFormProps, mockDashboards, mockInstances, VisualizePage() (+10 more)

### Community 57 - "KrknAIApiClient"
Cohesion: 0.14
Nodes (3): createKrknAIHttpError(), KrknAIApiClient, KrknAIConfigValidationError

### Community 58 - "workflowsApi.ts"
Cohesion: 0.09
Nodes (27): react-icons, SaveWorkflowModal(), SaveWorkflowModalProps, buildGraph(), mergeVisibleCategorySelection(), saveWorkflowModalStyles, savedWorkflow, baseSavedWorkflow (+19 more)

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
Cohesion: 0.23
Nodes (12): canReuseCacheEntry(), extractDefaultValues(), ScenarioConfigStep(), fetchScenarioDetail(), scenarioDetailCache, ScenarioDetailCacheEntry, scenarioDetailCacheKey(), renderStep() (+4 more)

### Community 64 - "AuthContext.tsx"
Cohesion: 0.18
Nodes (13): ProtectedRoute(), AuthAction, AuthContext, AuthProvider(), AuthProviderProps, authReducer(), initialState, LogoutConsumer() (+5 more)

### Community 65 - "apiClient.ts"
Cohesion: 0.20
Nodes (5): ApiError, authenticatedFetch(), createApiError(), UnauthorizedHandler, TestApiClient

### Community 66 - "FileForm.tsx"
Cohesion: 0.28
Nodes (9): FileForm(), loadFile(), FileFormProps, FileFormModal(), FileFormModalProps, FileManagementPage(), FilesTableProps, useFileManagementPage() (+1 more)

### Community 67 - "KrknAIPage.test.tsx"
Cohesion: 0.14
Nodes (10): advance(), flushReact(), mockRunResources, mocks, openWizardToConfiguration(), openWizardToPreview(), openWizardToPreviousRuns(), originalHiddenDescriptor (+2 more)

### Community 68 - "useScenarioRunsPoller.ts"
Cohesion: 0.17
Nodes (6): mockConnectionState, mockDispatch, mockScenarioRuns, hasChanges(), TERMINAL_PHASES, ScenarioRunStatusResponse

### Community 69 - "ResiliencyHistoryPage.tsx"
Cohesion: 0.17
Nodes (12): AppliedFilters, clusterIdentity(), ClusterOption, hasHistoryData(), ResiliencyHistoryPage(), emptyHistory, mocks, multiHistory (+4 more)

### Community 70 - "studioImport.ts"
Cohesion: 0.25
Nodes (14): assertValidNodeIds(), buildStudioExport(), computeDepths(), graphNodeToStudioConfig(), isGraphMapShape(), isStudioWorkflowShape(), parseImportedWorkflow(), reconstructWorkflowFromGraph() (+6 more)

### Community 71 - "useKrknAIOrigins.ts"
Cohesion: 0.44
Nodes (8): ChildOrigins, errorMessage(), httpStatus(), isOptionalOriginLookupFailure(), labelValue(), useKrknAIOrigins(), loadOrigins(), isTerminalAIRunPhase()

### Community 72 - "krknAiArchive.ts"
Cohesion: 0.24
Nodes (12): buildKrknAiArchiveFiles(), crc32(), CRC_TABLE, createKrknAiZipArchive(), jsonFile(), KrknAiArchiveFile, safeFileSegment(), textFile() (+4 more)

### Community 73 - "UI Style Guide"
Cohesion: 0.12
Nodes (15): 1. Buttons & Icons, 2. Loaders & States, 3. Tables, Forms & Modals, 4. Accessibility & general, Button variants, Empty state, Error state, Forms (+7 more)

### Community 74 - "index.tsx"
Cohesion: 0.23
Nodes (11): Handlers, makeHandlers(), renderSidebar(), AppSidebar(), AppSidebarProps, SidebarPFNav(), SIDEBAR_EXPANDED_WIDTH, SIDEBAR_RAIL_WIDTH (+3 more)

### Community 75 - "krknAiWebsocketHandlers.ts"
Cohesion: 0.28
Nodes (11): getPreviewAiRun(), listPreviewAiChildren(), childLogsHandler, childLogsWs, initialLines(), LogSocket, orchestratorLogsHandler, orchestratorLogsWs (+3 more)

### Community 76 - "JobsList.tsx"
Cohesion: 0.18
Nodes (14): GRAPH_RUN_TERMINAL_PHASES, rollbackProgress(), toUnifiedRunItem(), UnifiedRunItem, ClusterResiliencyScore, GraphRunSummary, ResiliencyScoreResponse, RollbackRunSummary (+6 more)

### Community 77 - "ScenarioHealthCharts.tsx"
Cohesion: 0.29
Nodes (12): colors, formatNumber(), MeasuredSample, measurementDetails(), MeasurementField, measurementFields(), MeasurementTooltip(), OutcomeMeasurement() (+4 more)

### Community 78 - "useReportActions.ts"
Cohesion: 0.25
Nodes (6): mockDownloadReportHTML, mockDownloadReportPDF, mockGetReportStatus, UseReportActionsOptions, UseReportActionsResult, ReportStatus

### Community 79 - "useNotifications"
Cohesion: 0.17
Nodes (17): RegistryForm(), LoadWorkflowSelect(), RunWorkflowModal(), renderModal(), signatureState, signedNode, unsignedNode, SaveWorkflowConfirmModal() (+9 more)

### Community 80 - "TargetsList.tsx"
Cohesion: 0.22
Nodes (9): encodeBase64(), TargetForm(), TargetFormProps, TargetsList(), CreateTargetRequest, SecretType, TargetOperationResponse, UpdateTargetRequest (+1 more)

### Community 82 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, build, build:preview, dev, dev:preview, lint, preview, test (+4 more)

### Community 83 - "KrknOperatorTarget CRUD API - Frontend Requirements"
Cohesion: 0.17
Nodes (12): 🔐 Best Practices, Complete Test Flow, 🔒 Credentials Handling, Endpoints Overview, Example React Hook, Form Validation Example, Frontend Implementation Guide, KrknOperatorTarget CRUD API - Frontend Requirements (+4 more)

### Community 84 - "BackupRestoreCard.tsx"
Cohesion: 0.20
Nodes (6): BackupRestoreCard(), formatBytes(), mockShowError, mockShowSuccess, backupRestoreApi, RestoreResponse

### Community 85 - "CategoryResponse"
Cohesion: 0.21
Nodes (11): CategoryFormProps, CategoryMultiSelect(), CategoryMultiSelectProps, categories, Harness(), RunCategoryStripeProps, StudioContextType, CategoryLoadStatus (+3 more)

### Community 86 - "CloudCredentialsCard.tsx"
Cohesion: 0.15
Nodes (15): CloudCredentialForm(), CloudCredentialsCard(), credentialAccessLabel(), credentialsCellStyle, credentialsHeaderCellStyle, credentialsTableStyle, mutedTextStyle, PROVIDER_ACCENT_COLORS (+7 more)

### Community 87 - "useWebSocket.ts"
Cohesion: 0.13
Nodes (14): mockConnect, mockDisconnect, mockGetState, mockOffMessage, mockOffRawMessage, mockOffStateChange, mockOnMessage, mockOnRawMessage (+6 more)

### Community 89 - "terminalValidation.ts"
Cohesion: 0.29
Nodes (10): ALLOWED_COMMANDS, BLOCKED_COMMANDS, BLOCKED_FLAGS, findBlockedFlag(), getAllowedCommands(), hasStreamingFlags(), isWriteCommand(), parseCommand() (+2 more)

### Community 90 - "IdentityManagement.tsx"
Cohesion: 0.17
Nodes (13): emptyProvider, NoProviderState(), PendingIdentityAction, ProviderForm, mocks, IdentityBlock, IdentityProvider, IdentityProviderInput (+5 more)

### Community 91 - "StudioWorkflow"
Cohesion: 0.20
Nodes (9): StudioProviderProps, ParsedImport, StudioExportFile, StudioWorkflow, GraphRunReplayPayload, mockGetGraphRun, mockGetGraphRunConfig, mockGetScenarios (+1 more)

### Community 92 - "UserManagement.test.tsx"
Cohesion: 0.18
Nodes (10): mockAuthState, mockCreateUser, mockDeleteUser, mockGetUser, mockIsAdmin, mockListGroups, mockListUsers, mockShowError (+2 more)

### Community 93 - "useScenarioRunDetail.test.tsx"
Cohesion: 0.17
Nodes (11): mockBuildResourceUrl, mockConnect, mockDisconnect, mockGetState, mockOffMessage, mockOffStateChange, mockOnMessage, mockOnStateChange (+3 more)

### Community 94 - "mockServiceWorker.js"
Cohesion: 0.36
Nodes (8): activeClientIds, getResponse(), handleRequest(), IS_MOCKED_RESPONSE, resolveMainClient(), respondWithMock(), sendToClient(), serializeRequest()

### Community 95 - "Development"
Cohesion: 0.20
Nodes (9): Development, Environment Variables, Krkn-AI run integration, krkn-operator-console, License, Mock development and PR previews, Other Commands, Prerequisites (+1 more)

### Community 96 - "Functional Requirements"
Cohesion: 0.20
Nodes (10): 10. Future Enhancements (Out of Scope for MVP), 1. Application Initialization Workflow, 4. State Management, 5. Configuration, 8.1 Project Structure, 8.2 Development Commands, 8. Development Workflow, API Service Client (+2 more)

### Community 97 - "@patternfly/react-core"
Cohesion: 0.20
Nodes (11): @patternfly/react-core, CreateGroupModal(), CreateGroupModalProps, LoadingScreenProps, TerminalContent(), TerminalContentProps, TerminalDrawer(), TerminalDrawerProps (+3 more)

### Community 98 - "4. Update Target"
Cohesion: 0.22
Nodes (9): 400 Bad Request, 404 Not Found, 4. Update Target, 500 Internal Server Error, Error Responses, Example Request, Path Parameters, Request Body (+1 more)

### Community 99 - "ScenariosRequest"
Cohesion: 0.20
Nodes (9): ScenarioDetailProps, ScenariosListStepProps, UseScenariosFetchResult, mockFetch, ScenarioDetail, ScenarioGlobals, ScenariosRequest, ScenariosResponse (+1 more)

### Community 100 - "AppContext.test.tsx"
Cohesion: 0.32
Nodes (6): renderApp(), AppProvider(), renderWithProvider(), StateReader(), AppProviderWrapper(), GraphRunState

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
Nodes (10): ProviderConfigTabProps, AppContext, AppContextType, AppProviderProps, appReducer(), initialState, AppAction, AppState (+2 more)

### Community 105 - "__tests__/RunCategoryActions.test.tsx"
Cohesion: 0.25
Nodes (7): categories, defaultProps, mockClosePreview, mockHandleDownload, mockHandlePreview, mockReportReturn, mockRetry

### Community 106 - "services/index.ts"
Cohesion: 0.25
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

### Community 112 - "ScenarioDetail.tsx"
Cohesion: 0.25
Nodes (10): ClusterConflictWarning(), FileSelector(), readFileAsBase64(), ScenarioDetail(), ScenarioParameterSections(), useVisibleCategories(), ScenarioFileMount, ScenarioReference (+2 more)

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

### Community 120 - "schemaParser.ts"
Cohesion: 0.23
Nodes (11): FieldType, CustomSchemaField, JsonSchema, JsonSchemaProperty, flattenJsonSchemaProperties(), generateLabel(), mapCustomSchemaType(), mapJsonSchemaType() (+3 more)

### Community 121 - "allowScripts"
Cohesion: 0.50
Nodes (4): allowScripts, esbuild@0.21.5, esbuild@0.27.3, fsevents@2.3.3

### Community 122 - "3. UI Components"
Cohesion: 0.50
Nodes (4): 3.1 Loading Screen / Poller Component, 3.2 Cluster Selector Component, 3.3 Error Handling Component, 3. UI Components

### Community 123 - "7. Deployment"
Cohesion: 0.50
Nodes (4): 7.1 Docker Container, 7.2 Nginx Configuration, 7.3 Kubernetes Deployment, 7. Deployment

### Community 124 - "9. Testing Requirements"
Cohesion: 0.50
Nodes (4): 9.1 Unit Tests, 9.2 Integration Tests, 9.3 E2E Tests (Optional), 9. Testing Requirements

### Community 125 - "EditGroupModal.tsx"
Cohesion: 0.29
Nodes (8): ClusterOfflineIndicator(), ClusterOfflineIndicatorProps, formatCheckedAt(), Action, ClusterPermissionsTable(), ClusterPermissionsTableProps, EditGroupModalProps, ClusterPermissions

### Community 128 - "krknAiHandlers.ts"
Cohesion: 0.21
Nodes (10): clustersField(), JsonRecord, krknAiHandlers, record(), registryContextField(), requestBody(), stringField(), getPreviewAiConfigFile() (+2 more)

### Community 129 - "Registry Management Endpoints"
Cohesion: 0.22
Nodes (8): Create Registry (Admin), Delete Registry (Admin), Get Available Registries (User), Get Registry (Admin), List Registries (Admin), Registry Management Endpoints, Update Registry (Admin), Keycloak OIDC console test

### Community 130 - "LogViewer.tsx"
Cohesion: 0.27
Nodes (6): anser, LogLine, LogTerminal, LogTerminalProps, LogViewerProps, RawMessageHandler

### Community 140 - "useActiveRunsPoller.test.tsx"
Cohesion: 0.20
Nodes (9): mockBuildResourceUrl, mockConnect, mockDisconnect, mockGetState, mockOffMessage, mockOffStateChange, mockOnMessage, mockOnStateChange (+1 more)

### Community 141 - "ActiveRunsSummary.tsx"
Cohesion: 0.47
Nodes (5): ActiveRunsModal(), ActiveRunsModalProps, ActiveRunsSummary(), ActiveRunsSummaryProps, ActiveRunsResponse

### Community 142 - "ResiliencyScoreTooltip.tsx"
Cohesion: 0.57
Nodes (7): getLabelDisplay(), PerClusterBreakdown(), ResiliencyScoreTooltip(), ScoreHeader(), formatScore(), getScoreColor(), isScoreCalculating()

### Community 143 - "config.ts"
Cohesion: 0.43
Nodes (4): config, useProviderConfigPoller(), pollConfigStatus(), parseSchema()

### Community 144 - "User Management Endpoints"
Cohesion: 0.29
Nodes (6): Create User, Delete User, Get User, List Users, Update User, User Management Endpoints

### Community 145 - "ResiliencyScoreBox.tsx"
Cohesion: 0.48
Nodes (5): ResiliencyScoreBox(), ResiliencyScoreBoxProps, ResiliencyScoreNA(), ResiliencyScoreTooltipProps, GraphClusterScore

### Community 146 - "useKrknAIOrigins.test.ts"
Cohesion: 0.29
Nodes (3): mocks, run(), RunFixture

### Community 147 - "fieldUtils.ts"
Cohesion: 0.52
Nodes (5): isCloudEnvVar(), getFieldPreviewDisplayValue(), isServerInjectedField(), MASKED_VALUE_DISPLAY, ServerInjectedFieldContext

### Community 148 - "main.tsx"
Cohesion: 0.40
Nodes (3): react-dom, enablePreviewMode(), worker

### Community 149 - "Best Practices"
Cohesion: 0.40
Nodes (5): Best Practices, Frontend Error Handling, Rate Limiting, Security, Token Management

## Knowledge Gaps
- **17 isolated node(s):** `@patternfly/patternfly`, `@patternfly/react-styles`, `@types/dagre`, `victory`, `@types/react` (+12 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 959 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `CreateRun.tsx`, `operatorApi.ts`, `ClusterMultiSelector.tsx`, `krknAiState.ts`, `Settings.tsx`, `groupsApi.ts`, `elasticsearchApi.ts`, `websocketService.ts`, `handlers.ts`, `cloudCredentialsApi.ts`, `ResiliencyHistoryChart.tsx`, `GraphRunDetail.tsx`, `UsersCard.tsx`, `RunCategoryActions.tsx`, `ScenarioRunDetailModal.tsx`, `DynamicFormBuilder.tsx`, `ElasticsearchDataView.tsx`, `ElasticsearchAlertsTab.tsx`, `App.tsx`, `cloudProviderUtils.ts`, `StudioCanvas.tsx`, `ResiliencyHistoryConfigurationTooltip.tsx`, `authService.ts`, `package.json`, `websocketHandlers.ts`, `WorkspacesCard.tsx`, `FilesTable.tsx`, `registriesApi.ts`, `StudioContext.tsx`, `Login.tsx`, `react`, `components/JobsList.test.tsx`, `graphRunsApi.ts`, `RunList.tsx`, `componentsApi.ts`, `GraphRunDetail.test.tsx`, `Studio/index.ts`, `BaseApiClient`, `workflowsApi.ts`, `AuthContext.tsx`, `apiClient.ts`, `KrknAIPage.test.tsx`, `useScenarioRunsPoller.ts`, `ResiliencyHistoryPage.tsx`, `studioImport.ts`, `krknAiArchive.ts`, `index.tsx`, `JobsList.tsx`, `useReportActions.ts`, `useNotifications`, `MockWebSocket`, `BackupRestoreCard.tsx`, `CategoryResponse`, `useWebSocket.ts`, `identityApi`, `terminalValidation.ts`, `IdentityManagement.tsx`, `StudioWorkflow`, `UserManagement.test.tsx`, `useScenarioRunDetail.test.tsx`, `@patternfly/react-core`, `ScenariosRequest`, `AppContext.test.tsx`, `AppContext.tsx`, `__tests__/RunCategoryActions.test.tsx`, `services/index.ts`, `FileForm.test.tsx`, `LoadWorkflowSelect.test.tsx`, `schemaParser.ts`, `EditGroupModal.tsx`, `setup.ts`, `useActiveRunsPoller.test.tsx`, `ActiveRunsSummary.tsx`, `config.ts`, `ResiliencyScoreBox.tsx`, `useKrknAIOrigins.test.ts`, `fieldUtils.ts`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **What connects `@patternfly/patternfly`, `@patternfly/react-styles`, `@types/dagre` to the rest of the system?**
  _17 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `CreateRun.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06467661691542288 - nodes in this community are weakly interconnected._
- **Why does `identityApi` connect `identityApi` to `Registry Management Endpoints`, `Login.tsx`, `User Management Endpoints`, `Provider Configuration API Specification`, `BaseApiClient`, `IdentityManagement.tsx`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `operatorApi.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.046093064091308165 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `CreateRun.tsx`, `operatorApi.ts`, `ClusterMultiSelector.tsx`, `LogViewer.tsx`, `Settings.tsx`, `groupsApi.ts`, `elasticsearchApi.ts`, `websocketService.ts`, `useActiveRunsPoller.test.tsx`, `ActiveRunsSummary.tsx`, `config.ts`, `ResiliencyHistoryChart.tsx`, `GraphRunDetail.tsx`, `UsersCard.tsx`, `ResiliencyScoreBox.tsx`, `RunCategoryActions.tsx`, `ScenarioRunDetailModal.tsx`, `main.tsx`, `DynamicFormBuilder.tsx`, `ElasticsearchDataView.tsx`, `@patternfly/react-icons`, `ElasticsearchAlertsTab.tsx`, `App.tsx`, `StudioCanvas.tsx`, `ResiliencyHistoryConfigurationTooltip.tsx`, `package.json`, `RunDetail.tsx`, `WorkspacesCard.tsx`, `FilesTable.tsx`, `registriesApi.ts`, `StudioContext.tsx`, `Login.tsx`, `ScenarioExplorer.tsx`, `components/JobsList.test.tsx`, `RunList.tsx`, `componentsApi.ts`, `Studio/index.ts`, `BaseApiClient`, `workflowsApi.ts`, `ScenarioConfigStep.tsx`, `AuthContext.tsx`, `FileForm.tsx`, `useScenarioRunsPoller.ts`, `ResiliencyHistoryPage.tsx`, `useKrknAIOrigins.ts`, `index.tsx`, `JobsList.tsx`, `ScenarioHealthCharts.tsx`, `useReportActions.ts`, `useNotifications`, `TargetsList.tsx`, `BackupRestoreCard.tsx`, `CategoryResponse`, `CloudCredentialsCard.tsx`, `useWebSocket.ts`, `IdentityManagement.tsx`, `useScenarioRunDetail.test.tsx`, `@patternfly/react-core`, `ScenariosRequest`, `AppContext.tsx`, `ScenarioDetail.tsx`, `EditGroupModal.tsx`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `krknAiState.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1166429587482219 - nodes in this community are weakly interconnected._