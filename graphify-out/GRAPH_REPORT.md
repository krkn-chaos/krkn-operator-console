# Graph Report - krkn-operator-console  (2026-12-17)

## Corpus Check
- 476 files · ~377,403 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: (none) 8, .jsonl 2, .example 1)

## Summary
- 3605 nodes · 8732 edges · 189 communities (172 shown, 17 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 69 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4615f034`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- configModel.ts
- operatorApi.ts
- ClusterMultiSelector.tsx
- krknAiState.ts
- BackupRestoreCard.tsx
- @patternfly/react-core
- resiliencyHistoryReport.ts
- vitest
- elasticsearchApi.ts
- websocketService.ts
- API Documentation
- handlers.ts
- Completed Tasks
- API Endpoints
- CloudCredentialsCard.tsx
- provider.ts
- ResiliencyHistoryPage.tsx
- GraphRunDetail.tsx
- App.tsx
- VisualizeInstallCard
- RollbackMenuAction.tsx
- NodeDetailModal.tsx
- Provider Configuration API Specification
- CategoryResponse
- ElasticsearchDataView.tsx
- IdentityManagement.tsx
- ViewGroupMembersModal
- ElasticsearchAlertsTab.tsx
- krknAiApi.ts
- App
- ScenarioDetail
- AuthService
- @patternfly/react-core
- ResiliencyHistoryConfigurationTooltip.tsx
- authService.ts
- Frontend Authentication Tasks - Import Guide
- package.json
- RunDetail.tsx
- websocketHandlers.ts
- WebSocketService
- WorkspacesCard.tsx
- containers
- registriesApi.ts
- detectCircularDependencies
- AuthContext.tsx
- ScenarioExplorer.tsx
- cloudProviderUtils.ts
- components/JobsList.test.tsx
- graphRunsApi.ts
- CLAUDE.md - Project Instructions
- RunList.tsx
- devDependencies
- Deployment Scripts
- componentsApi.ts
- GraphRunDetail.test.tsx
- Studio.tsx
- VisualizeInstallCard.tsx
- KrknAIApiClient
- workflowsApi.test.ts
- compilerOptions
- Krkn Operator Console - Architecture
- dependencies
- Krkn Operator Console - Requirements
- ScenarioConfigStep.tsx
- @patternfly/react-table
- BaseApiClient
- FilesTable.tsx
- KrknAIPage.test.tsx
- useScenarioRunsPoller.ts
- with
- studioImport.ts
- useKrknAIOrigins.ts
- krknAiArchive.ts
- UI Style Guide
- index.tsx
- clusterParameterOptions.ts
- resiliency.ts
- ScenarioHealthCharts.tsx
- with
- react
- App.tsx
- MockWebSocket
- scripts
- KrknOperatorTarget CRUD API - Frontend Requirements
- backupRestoreApi.ts
- resiliencyHistoryUtils.ts
- ResiliencyHistoryChart.tsx
- useWebSocket.test.tsx
- Login.tsx
- ScenarioDetail.tsx
- Login.tsx
- steps
- UserManagement.test.tsx
- schemaParser.ts
- mockServiceWorker.js
- Development
- Functional Requirements
- useClusterDiscovery.ts
- 4. Update Target
- ScenarioDetail.test.tsx
- services/index.ts
- REQUIREMENTS.md
- 1. Create Target
- 5. Delete Target
- krknAiWebsocketHandlers.ts
- ScenarioRunDetailModal.tsx
- RegistriesCard
- compilerOptions
- 2. List Targets
- 3. Get Target by UUID
- Error Responses
- FAQ
- labels
- Agent Instructions
- steps
- FitnessChart.tsx
- 2. API Endpoints Integration
- 6. Non-Functional Requirements
- description
- useNotifications
- steps
- allowScripts
- 3. UI Components
- 7. Deployment
- 9. Testing Requirements
- components/index.ts
- @testing-library/jest-dom
- TARGET_PROVIDER_CONFIG_SPEC.md
- krknAiHandlers.ts
- OIDC_KEYCLOAK_TEST.md
- labels
- vite-env.d.ts
- CreateRun
- build-and-push.sh
- deploy-k8s.sh
- dev-setup.sh
- logs.sh
- test-local-docker.sh
- undeploy-k8s.sh
- AppContext.tsx
- TriggerNodeEditorModal.tsx
- labels
- steps
- HealthChecksEditor.tsx
- App.test.tsx
- WizardStepper
- stale.yml
- KrknAIRunSummary
- targetAvailability.ts
- EditGroupModal
- JobsList
- Studio/WorkflowDetailsPanel.test.tsx
- TargetsList
- needs-rebase.yml
- EditorRemovals.test.tsx
- JobsList.tsx
- VisualizeInstallCard
- RunCategoryActions
- ClusterComponentsEditor.tsx
- CreateRun.tsx
- UsersCard
- slash-to-add-label.yml
- ResiliencyScoreModal.tsx
- ManagedFileSelect.tsx
- ScenariosList.tsx
- ClusterPermissionsTable.tsx
- useCategoryManagementPage
- CreateGroupModal
- KrknAIScenarioDetail
- LogViewer
- FileForm
- Settings
- FitnessFunctionEditor.tsx
- Test connection
- ClusterOptionInput
- react-router-dom
- vite
- FileInfo
- StudioNodeEditorModal.test.tsx
- useFileManagementPage
- LoadWorkflowSelect.tsx
- LogTerminal.tsx
- ResiliencyScoreBox.tsx
- TriggerNodeEditorModal
- FileForm.test.tsx
- WorkflowDetailsPanel
- triggerSecrets.test.ts
- startScenarioReplay

## God Nodes (most connected - your core abstractions)
1. `vitest` - 181 edges
2. `react` - 141 edges
3. `@testing-library/react` - 122 edges
4. `@patternfly/react-core` - 121 edges
5. `operatorApi` - 92 edges
6. `@patternfly/react-icons` - 74 edges
7. `@testing-library/user-event` - 74 edges
8. `useNotifications()` - 71 edges
9. `OperatorApiClient` - 50 edges
10. `App()` - 43 edges

## Surprising Connections (you probably didn't know these)
- `Request Body` --references--> `CreateTargetRequest`  [INFERRED]
  spec.orig/REQUIREMENTS.md → src/types/api.ts
- `Description` --references--> `ScenariosRequest`  [INFERRED]
  spec.orig/agent-specs/REQUIREMENTS-MVP.md → src/types/api.ts
- `Phase 3: State Management ✅` --references--> `useAppContext()`  [INFERRED]
  spec.orig/agent-specs/PROGRESS-MVP.md → src/context/AppContext.tsx
- `Phase 4: Custom Hooks ✅` --references--> `useTargetPoller()`  [INFERRED]
  spec.orig/agent-specs/PROGRESS-MVP.md → src/hooks/useTargetPoller.ts
- `Tables` --references--> `usePagination()`  [INFERRED]
  src/UI_STYLE_GUIDE.md → src/hooks/usePagination.ts

## Import Cycles
- None detected.

## Communities (189 total, 17 thin omitted)

### Community 0 - "configModel.ts"
Cohesion: 0.15
Nodes (14): componentData(), createEditableConfigDraft(), documentValue(), FitnessValueType, GeneticSettingsDraft, numberValue(), numericError(), record() (+6 more)

### Community 1 - "operatorApi.ts"
Cohesion: 0.03
Nodes (40): queryResult, ResiliencyScoreModalProps, TerminalContentProps, mockUseClusterDiscovery, OperatorApiClient, parseRollbackAvailability(), rollbackStates, mockFetch (+32 more)

### Community 2 - "ClusterMultiSelector.tsx"
Cohesion: 0.29
Nodes (9): ClusterMultiSelector(), handleSelectAll(), isSelected(), ClusterMultiSelectorProps, clusters, renderSelector(), RunWorkflowModalProps, Cluster (+1 more)

### Community 3 - "krknAiState.ts"
Cohesion: 0.10
Nodes (40): yaml@^2.9.1, yaml, buildState(), capturePartialMeasurements(), clone(), commitScenario(), configFiles, configs (+32 more)

### Community 4 - "BackupRestoreCard.tsx"
Cohesion: 0.23
Nodes (11): ArchiveType, BackupRestoreCard(), handleDownloadBackup(), handleFileChange(), handleRemoteSourceChange(), handleRestoreConfirm(), formatBytes(), getArchiveType() (+3 more)

### Community 5 - "@patternfly/react-core"
Cohesion: 0.14
Nodes (17): @patternfly/react-core, @patternfly/react-icons, AddMembersModalProps, CreateGroupModalProps, EditGroupModalProps, configEntryCellStyle, GroupsCardProps, mockGroups (+9 more)

### Community 6 - "resiliencyHistoryReport.ts"
Cohesion: 0.12
Nodes (45): jspdf, addPageFooters(), buildResiliencyHistoryPdf(), buildSnapshotRows(), clusterDisplayName(), collectConfigurations(), COLORS, ConfigurationRunType (+37 more)

### Community 7 - "vitest"
Cohesion: 0.06
Nodes (27): @testing-library/react, @testing-library/user-event, vitest, groupsResponse, makeRect(), filesResponse, SerializedGeneticBudget, fileField (+19 more)

### Community 8 - "elasticsearchApi.ts"
Cohesion: 0.09
Nodes (24): ElasticsearchAlertsTabProps, config, renderAlerts(), result, showError, ElasticsearchConfigFormProps, mockAlertsResult, mockConfigs (+16 more)

### Community 9 - "websocketService.ts"
Cohesion: 0.13
Nodes (23): LogViewerProps, defaultProps, graphJob, mockConnectionState, scenarioJob, EMPTY_CATEGORIES, EMPTY_FILTERS, EMPTY_PAGINATION (+15 more)

### Community 10 - "API Documentation"
Cohesion: 0.05
Nodes (37): 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 500 Internal Server Error, API Documentation, Authentication (+29 more)

### Community 11 - "handlers.ts"
Cohesion: 0.07
Nodes (30): msw, config, handlers, mockCategories, mockClusters, mockDummyWorkflowDetail, mockFiles, mockGraphRunDetails (+22 more)

### Community 12 - "Completed Tasks"
Cohesion: 0.05
Nodes (35): API Integration, Architecture Summary, Completed Tasks, Components Created, Components Updated, Features Added, Features Added, Immediate Next Actions (+27 more)

### Community 13 - "API Endpoints"
Cohesion: 0.05
Nodes (37): Access Control, Access Control, Account Features, Admin Role, Advanced User Management, API Endpoints, Audit and Compliance, Base URL (+29 more)

### Community 14 - "CloudCredentialsCard.tsx"
Cohesion: 0.09
Nodes (21): CloudCredentialForm(), buildProviderFields(), handleSubmit(), validateGcpJson(), CloudCredentialFormProps, CloudCredentialsCard(), credentialAccessLabel(), credentialsCellStyle (+13 more)

### Community 15 - "provider.ts"
Cohesion: 0.12
Nodes (17): ProviderConfigTab(), ProviderConfigTabProps, ADMIN_ONLY_TAB_KEYS, SETTINGS_TAB_KEYS, ProvidersApi, providersApi, CreateProviderConfigResponse, GetProviderConfigResponse (+9 more)

### Community 16 - "ResiliencyHistoryPage.tsx"
Cohesion: 0.14
Nodes (17): AppliedFilters, clusterIdentity(), ClusterOption, hasHistoryData(), ResiliencyHistoryPage(), applyFilters(), exportPdf(), invalidateQuery() (+9 more)

### Community 17 - "GraphRunDetail.tsx"
Cohesion: 0.20
Nodes (8): getLayoutedElements(), GraphRunDetail(), handleExport(), GraphRunDetailProps, nodeTypes, ScenarioRunDetailModal(), handleExport(), downloadJson()

### Community 18 - "App.tsx"
Cohesion: 0.11
Nodes (21): ChangePasswordFormProps, mockGroups, mockUsers, UserDetails(), UserDetailsProps, UserForm(), handleSubmit(), validate() (+13 more)

### Community 19 - "VisualizeInstallCard"
Cohesion: 0.05
Nodes (40): fetchJson(), mockFetchJson, AddGroupMemberRequest, BaseField, BooleanField, DEFAULT_WORKLOAD_IMAGE_TAGS, ElasticsearchSortOrder, ErrorResponse (+32 more)

### Community 20 - "RollbackMenuAction.tsx"
Cohesion: 0.13
Nodes (18): RollbackActions(), RollbackActionsProps, job, canExecuteRollback(), RollbackAttempt, RollbackConfirmation(), RollbackMenuAction(), RollbackMenuActionProps (+10 more)

### Community 21 - "NodeDetailModal.tsx"
Cohesion: 0.23
Nodes (7): formatTimestamp(), NodeDetailModal(), NodeDetailModalProps, mockGetScenarioRunStatus, ClusterJobPhase, NodeStatus, getJobPhaseDisplay()

### Community 22 - "Provider Configuration API Specification"
Cohesion: 0.06
Nodes (30): 1. List Available Providers (Optional), 1. List Providers, 2. Create Config Request, 2. Get Provider Config Status, 2. Update Provider Status, 3. Create Provider Config Request, 3. Poll for Completion, 3. Update Provider Configuration (+22 more)

### Community 23 - "CategoryResponse"
Cohesion: 0.17
Nodes (25): CategoryFormProps, ClusterAwareField(), ClusterAwareFieldProps, ClusterOptionInputProps, DynamicFormBuilderProps, DynamicFormBuilderWithTracking(), DynamicFormBuilderWithTrackingProps, ScrollableFieldGroupWithTracking() (+17 more)

### Community 24 - "ElasticsearchDataView.tsx"
Cohesion: 0.07
Nodes (43): ElasticsearchConfigForm(), groupIdentifier(), buildClusterConfigRows(), buildPodRecoveryData(), ClusterConfigTable(), displayValue(), ElasticsearchDataView(), buildFilters() (+35 more)

### Community 25 - "IdentityManagement.tsx"
Cohesion: 0.09
Nodes (26): AccountLoadState(), emptyProvider, failure(), groupDiscoveryMode(), hasMapping(), IdentityManagement(), confirmAction(), confirmMapping() (+18 more)

### Community 26 - "ViewGroupMembersModal"
Cohesion: 0.28
Nodes (5): AddMembersModal(), ViewGroupMembersModal(), handleConfirmRemove(), handleMembersAdded(), loadMembers()

### Community 27 - "ElasticsearchAlertsTab.tsx"
Cohesion: 0.11
Nodes (27): ALERT_FILTER_OPTIONS, alertSeverity(), alertSeverityColor(), AlertSortColumn, alertSummaryField(), ElasticsearchAlertsTab(), removeFilters(), runQuery() (+19 more)

### Community 28 - "krknAiApi.ts"
Cohesion: 0.15
Nodes (18): KrknAIApiRequestOptions, KrknAIArtifactStatus, KrknAIConfigRequest, KrknAIConfigResponse, KrknAIConfigValidationOptions, KrknAIConfigValidationResponse, KrknAIDiscoveryRequest, KrknAIDiscoveryResponse (+10 more)

### Community 29 - "App"
Cohesion: 0.07
Nodes (12): App(), checkStudioGuard(), handleCreateJob(), handleNavigateToCategories(), handleNavigateToElasticsearchData(), handleNavigateToFiles(), handleNavigateToHome(), handleNavigateToKrknAI() (+4 more)

### Community 30 - "ScenarioDetail"
Cohesion: 0.13
Nodes (12): readFileAsBase64(), ScenarioDetail(), applyCloudCredential(), executeScenarioRun(), handleConflictContinue(), handleFormChange(), handleKeyboardRunScenario(), handlePreview() (+4 more)

### Community 31 - "AuthService"
Cohesion: 0.16
Nodes (7): AuthState, AuthService, AuthSession, clearAuthStorage(), hasLegacyAuth(), parseCookieSession(), User

### Community 32 - "@patternfly/react-core"
Cohesion: 0.08
Nodes (16): reactflow@^11.11.4, reactflow, DeletableEdge(), edgeTypes, nodeTypes, StudioCanvasProps, StudioNode(), formatValue() (+8 more)

### Community 33 - "ResiliencyHistoryConfigurationTooltip.tsx"
Cohesion: 0.13
Nodes (16): ConfigRows(), ConfigurationRunType, displayValue(), GraphConfiguration(), GraphNode(), ResiliencyHistoryConfigurationTooltip(), RunConfiguration, ScenarioConfiguration() (+8 more)

### Community 34 - "authService.ts"
Cohesion: 0.15
Nodes (17): AuthContextValue, { createRootMock, workerStartMock }, AUTH_STORAGE_KEY_LIST, AuthSessionRecord, emptySession(), readLegacySession(), readUserFromStorage(), AUTH_SESSION_STORAGE_KEY (+9 more)

### Community 35 - "Frontend Authentication Tasks - Import Guide"
Cohesion: 0.08
Nodes (24): 1. Initialize Beads (if not already done), 2. Import the Frontend Tasks, 3. Verify Import, API Reference, Documentation, Frontend Authentication Tasks - Import Guide, Need Help?, Notes (+16 more)

### Community 36 - "package.json"
Cohesion: 0.13
Nodes (14): eslint@^8.55.0, @types/react-router-dom@^5.3.3, @typescript-eslint/eslint-plugin@^6.14.0, @typescript-eslint/parser@^6.14.0, msw, workerDirectory, name, private (+6 more)

### Community 37 - "RunDetail.tsx"
Cohesion: 0.21
Nodes (19): errorText(), isActive(), KrknAIPage(), mergeSummaryIntoRun(), phaseOf(), ConfigState, errorStatus(), errorText() (+11 more)

### Community 38 - "websocketHandlers.ts"
Cohesion: 0.09
Nodes (21): enablePreviewMode(), worker, krknAiWebsocketHandlers, server, server, createRunsMessage(), dashboardHandler, dashboardWs (+13 more)

### Community 39 - "WebSocketService"
Cohesion: 0.13
Nodes (6): WebSocketService, ClientMessage, ConnectionStateHandler, ManagedConnection, MessageHandler, WebSocketConnectionOptions

### Community 40 - "WorkspacesCard.tsx"
Cohesion: 0.10
Nodes (23): RollbackWorkspaceWarning(), RollbackWorkspaceWarningProps, roleState, NodeMetadataStep(), NodeMetadataStepProps, renderStep(), Harness(), isDnsSubdomain() (+15 more)

### Community 41 - "containers"
Cohesion: 0.05
Nodes (46): apiVersion, image, imagePullPolicy, livenessProbe, name, ports, readinessProbe, resources (+38 more)

### Community 42 - "registriesApi.ts"
Cohesion: 0.13
Nodes (17): RegistryFormProps, RFC-1123, RegistrySelectorStepProps, RegistriesApi, registriesApi, RFC-1123, fetchJson(), mockFetchJson (+9 more)

### Community 44 - "AuthContext.tsx"
Cohesion: 0.12
Nodes (19): AdminOnly(), AdminOnlyProps, ProtectedRoute(), ProtectedRouteProps, AuthAction, AuthContext, AuthProvider(), AuthProviderProps (+11 more)

### Community 45 - "ScenarioExplorer.tsx"
Cohesion: 0.19
Nodes (22): MetadataPanel(), MetadataPanelProps, CalculationStatus(), CancelledFitnessValue(), columns, displayValue(), formatFitness(), isBaselineScenario() (+14 more)

### Community 46 - "cloudProviderUtils.ts"
Cohesion: 0.13
Nodes (20): CLOUD_DISABLED_FIELDS, CLOUD_ENV_VAR_PREFIXES, CLOUD_TYPE_DESCRIPTION_TAGS, CLOUD_TYPE_FIELD_MATCHERS, CloudCredentialAccessFilter, CloudCredentialProviderFilter, credentialAccessLabel(), descriptionMatchesCloudType() (+12 more)

### Community 47 - "components/JobsList.test.tsx"
Cohesion: 0.11
Nodes (16): defaultProps, makeScenarioJobItem(), makeSortableRunItems(), mockLoadReportStatus, mockRole, noopSet, resetJobsMock(), setMockIsLoading() (+8 more)

### Community 48 - "graphRunsApi.ts"
Cohesion: 0.15
Nodes (10): GraphRunsApiClient, dfs(), fetch(), fetchJson(), mockFetch, mockFetchJson, GraphRunDetail, GraphRunListItem (+2 more)

### Community 49 - "CLAUDE.md - Project Instructions"
Cohesion: 0.10
Nodes (19): Architecture Principles, Before Committing, Before Writing Code, CLAUDE.md - Project Instructions, Code Organization & Reusability, Code Quality Standards, Communication, Critical Rules (+11 more)

### Community 50 - "RunList.tsx"
Cohesion: 0.17
Nodes (11): FitnessValue(), getClusterName(), phaseColor(), RunActionsMenu(), RunList(), dateTimeFormatter, formatDateTime(), preciseDateTimeFormatter (+3 more)

### Community 51 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, eslint-plugin-react-hooks@^4.6.0, eslint-plugin-react-refresh@^0.4.5, jsdom@^28.1.0, msw@^2.14.6, @testing-library/react@^16.3.2, @testing-library/user-event@^14.6.1, @types/react@^18.2.43 (+11 more)

### Community 52 - "Deployment Scripts"
Cohesion: 0.11
Nodes (17): `build-and-push.sh`, Common Workflows, `deploy-k8s.sh`, Deployment Scripts, `dev-setup.sh`, 🔧 Development, 🐳 Docker, First Time Deployment (+9 more)

### Community 53 - "componentsApi.ts"
Cohesion: 0.19
Nodes (11): consoleComponentManifest, consoleComponentName, ComponentVersionsAccess(), ComponentVersionsCard(), ComponentVersionsModal(), ComponentVersionsModalProps, ComponentDescription, ComponentManifest (+3 more)

### Community 54 - "GraphRunDetail.test.tsx"
Cohesion: 0.15
Nodes (5): mockCreateGraphRun, mockDownloadJson, mockGetGraphRun, mockGetGraphRunConfig, mockGetScenarios

### Community 55 - "Studio.tsx"
Cohesion: 0.12
Nodes (20): Studio(), handleDiscardAutosave(), handleResumeAutosave(), StudioContent(), clearAutosave(), loadAutosave(), saveAutosave(), workflow (+12 more)

### Community 56 - "VisualizeInstallCard.tsx"
Cohesion: 0.08
Nodes (25): TargetFormProps, availabilityLabels, configuredTarget, mockStartDiscovery, mockUseClusterDiscovery, VisualizeInstallFormProps, mockDashboards, mockInstances (+17 more)

### Community 57 - "KrknAIApiClient"
Cohesion: 0.13
Nodes (3): createKrknAIHttpError(), KrknAIApiClient, KrknAIConfigValidationError

### Community 58 - "workflowsApi.test.ts"
Cohesion: 0.19
Nodes (10): fetchJson(), mockFetchJson, WorkflowsApiClient, AvailableWorkflowsResponse, CreateWorkflowRequest, CreateWorkflowResponse, DeleteWorkflowResponse, UpdateWorkflowRequest (+2 more)

### Community 59 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+10 more)

### Community 60 - "Krkn Operator Console - Architecture"
Cohesion: 0.11
Nodes (17): Build & Deploy, Component Responsibilities, Data Flow, Development vs Production, Frontend, Initialization Flow, Krkn Operator Console - Architecture, Kubernetes Resources (+9 more)

### Community 61 - "dependencies"
Cohesion: 0.10
Nodes (21): dependencies, dagre@^0.8.5, jspdf@^4.2.1, @patternfly/patternfly@^5.2.0, @patternfly/react-charts@^7.4.9, @patternfly/react-core@^5.2.0, @patternfly/react-icons@^5.2.0, @patternfly/react-styles@^5.2.0 (+13 more)

### Community 62 - "Krkn Operator Console - Requirements"
Cohesion: 0.14
Nodes (14): API Compatibility, Architecture, Description, Description, description, Krkn Operator Console - Requirements, Notes, Overview (+6 more)

### Community 63 - "ScenarioConfigStep.tsx"
Cohesion: 0.17
Nodes (15): DynamicFormBuilder(), ScrollableFieldGroup(), ScenarioParameterSections(), canReuseCacheEntry(), extractDefaultValues(), ScenarioConfigStep(), applyCloudCredential(), fetchScenarioDetail() (+7 more)

### Community 64 - "@patternfly/react-table"
Cohesion: 0.16
Nodes (13): @patternfly/react-table@^5.2.0, @patternfly/react-table, CategoriesTable(), CategoriesTableProps, CategoryForm(), handleSubmit(), validate(), CategoryFormModal() (+5 more)

### Community 65 - "BaseApiClient"
Cohesion: 0.17
Nodes (6): mockFetch, UnifiedJobsResponse, authenticatedFetch(), BaseApiClient, createApiError(), TestApiClient

### Community 66 - "FilesTable.tsx"
Cohesion: 0.15
Nodes (12): canModifyFile(), FILE_PURPOSE_CONFIG, fileDisplayName(), FilesTable(), MultiFilter(), MultiFilterProps, SortColumn, SortDirection (+4 more)

### Community 67 - "KrknAIPage.test.tsx"
Cohesion: 0.14
Nodes (10): advance(), flushReact(), mockRunResources, mocks, openWizardToConfiguration(), openWizardToPreview(), openWizardToPreviousRuns(), originalHiddenDescriptor (+2 more)

### Community 68 - "useScenarioRunsPoller.ts"
Cohesion: 0.10
Nodes (19): mockBuildResourceUrl, mockConnect, mockDisconnect, mockGetState, mockOffMessage, mockOffStateChange, mockOnMessage, mockOnStateChange (+11 more)

### Community 69 - "with"
Cohesion: 0.06
Nodes (35): cancel-in-progress, group, concurrency, if, runs-on, steps, jobs, deploy (+27 more)

### Community 70 - "studioImport.ts"
Cohesion: 0.12
Nodes (27): StudioProviderProps, assembleExportFile(), assertValidNodeIds(), buildStudioExport(), computeDepths(), depthOf(), graphNodeToStudioConfig(), isGraphMapShape() (+19 more)

### Community 71 - "useKrknAIOrigins.ts"
Cohesion: 0.20
Nodes (10): mocks, RunFixture, ChildOrigins, errorMessage(), httpStatus(), isOptionalOriginLookupFailure(), labelValue(), useKrknAIOrigins() (+2 more)

### Community 72 - "krknAiArchive.ts"
Cohesion: 0.24
Nodes (12): buildKrknAiArchiveFiles(), crc32(), CRC_TABLE, createKrknAiZipArchive(), jsonFile(), KrknAiArchiveFile, safeFileSegment(), textFile() (+4 more)

### Community 73 - "UI Style Guide"
Cohesion: 0.13
Nodes (15): 1. Buttons & Icons, 2. Loaders & States, 3. Tables, Forms & Modals, 4. Accessibility & general, Button variants, Empty state, Error state, Forms (+7 more)

### Community 74 - "index.tsx"
Cohesion: 0.20
Nodes (11): Handlers, makeHandlers(), renderSidebar(), AppSidebar(), AppSidebarProps, SidebarPFNav(), SIDEBAR_EXPANDED_WIDTH, SIDEBAR_RAIL_WIDTH (+3 more)

### Community 75 - "clusterParameterOptions.ts"
Cohesion: 0.11
Nodes (19): useClusterParameterOptions(), ClusterObjectMetadata, ClusterResourceName, clusterOptionQueryKey(), ClusterOptionSource, ClusterRef, ClusterResourceReader, discoverClusterOptions() (+11 more)

### Community 76 - "resiliency.ts"
Cohesion: 0.20
Nodes (18): ClusterScoresSection(), ScenarioNode(), getLabelDisplay(), PerClusterBreakdown(), ResiliencyScoreTooltip(), ScoreHeader(), ClusterResiliencyScore, ResiliencyScoreResponse (+10 more)

### Community 77 - "ScenarioHealthCharts.tsx"
Cohesion: 0.17
Nodes (12): colors, formatNumber(), MeasuredSample, measurementDetails(), MeasurementField, measurementFields(), MeasurementTooltip(), OutcomeMeasurement() (+4 more)

### Community 78 - "with"
Cohesion: 0.07
Nodes (26): name, permissions, runs-on, steps, GH_TOKEN, jobs, build-and-push, name (+18 more)

### Community 79 - "react"
Cohesion: 0.08
Nodes (29): react, react-icons, Phase 4: Custom Hooks ✅, CategoryMultiSelect(), CategoryMultiSelectProps, categories, Harness(), SaveWorkflowModalProps (+21 more)

### Community 82 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, build, build:preview, dev, dev:preview, lint, preview, test (+4 more)

### Community 83 - "KrknOperatorTarget CRUD API - Frontend Requirements"
Cohesion: 0.17
Nodes (12): 🔐 Best Practices, Complete Test Flow, 🔒 Credentials Handling, Endpoints Overview, Example React Hook, Form Validation Example, Frontend Implementation Guide, KrknOperatorTarget CRUD API - Frontend Requirements (+4 more)

### Community 84 - "backupRestoreApi.ts"
Cohesion: 0.11
Nodes (14): mockShowError, mockShowSuccess, mockShowWarning, BackupDownloadOptions, BackupDownloadResponse, BackupDownloadResult, BackupRestoreApi, backupRestoreApi (+6 more)

### Community 85 - "resiliencyHistoryUtils.ts"
Cohesion: 0.18
Nodes (15): history, ReportInput, buildResiliencyHistoryCharts(), buildSeries(), ClusterSelectionInput, formatDate(), formatResiliencyHistoryTooltip(), ResiliencyHistoryChartMode (+7 more)

### Community 86 - "ResiliencyHistoryChart.tsx"
Cohesion: 0.11
Nodes (19): ActiveTooltip, ChartDomain, CLUSTER_COLORS, formatDate(), formatDateTick(), formatDelta(), getFullDomain(), getScoreTicks() (+11 more)

### Community 87 - "useWebSocket.test.tsx"
Cohesion: 0.17
Nodes (11): mockConnect, mockDisconnect, mockGetState, mockOffMessage, mockOffRawMessage, mockOffStateChange, mockOnMessage, mockOnRawMessage (+3 more)

### Community 89 - "ScenarioDetail.tsx"
Cohesion: 0.23
Nodes (11): renderField(), renderField(), ScenarioReference, isCloudEnvVar(), getFieldPreviewDisplayValue(), getInjectedFieldPlaceholder(), getManagedFileDisplayValue(), isServerInjectedField() (+3 more)

### Community 90 - "Login.tsx"
Cohesion: 0.17
Nodes (9): useCooldown(), Login(), toRouterRelativeReturnUrl(), Register(), handleSubmit(), validateForm(), renderLogin(), renderLogin() (+1 more)

### Community 91 - "steps"
Cohesion: 0.08
Nodes (25): runs-on, steps, concurrency, cancel-in-progress, group, VITE_BASE_URL, VITE_PREVIEW_MODE, jobs (+17 more)

### Community 92 - "UserManagement.test.tsx"
Cohesion: 0.18
Nodes (10): mockAuthState, mockCreateUser, mockDeleteUser, mockGetUser, mockIsAdmin, mockListGroups, mockListUsers, mockShowError (+2 more)

### Community 93 - "schemaParser.ts"
Cohesion: 0.20
Nodes (14): useProviderConfigPoller(), pollConfigStatus(), FieldType, CustomSchemaField, JsonSchema, JsonSchemaProperty, flattenJsonSchemaProperties(), generateLabel() (+6 more)

### Community 94 - "mockServiceWorker.js"
Cohesion: 0.36
Nodes (8): activeClientIds, getResponse(), handleRequest(), IS_MOCKED_RESPONSE, resolveMainClient(), respondWithMock(), sendToClient(), serializeRequest()

### Community 95 - "Development"
Cohesion: 0.20
Nodes (9): Development, Environment Variables, Krkn-AI run integration, krkn-operator-console, License, Mock development and PR previews, Other Commands, Prerequisites (+1 more)

### Community 96 - "Functional Requirements"
Cohesion: 0.20
Nodes (10): 10. Future Enhancements (Out of Scope for MVP), 1. Application Initialization Workflow, 4. State Management, 5. Configuration, 8.1 Project Structure, 8.2 Development Commands, 8. Development Workflow, API Service Client (+2 more)

### Community 97 - "useClusterDiscovery.ts"
Cohesion: 0.16
Nodes (7): TerminalContent(), TerminalDrawer(), TerminalDrawerProps, renderDrawer(), transformDiscoveredClusters(), useClusterDiscovery(), CreateTargetResponse

### Community 98 - "4. Update Target"
Cohesion: 0.22
Nodes (9): 400 Bad Request, 404 Not Found, 4. Update Target, 500 Internal Server Error, Error Responses, Example Request, Path Parameters, Request Body (+1 more)

### Community 99 - "ScenarioDetail.test.tsx"
Cohesion: 0.08
Nodes (18): mockCredentials, ScenarioDetailProps, Form(), roleState, EMPTY_TOUCHED, EMPTY_VALUES, Harness(), buildGraph() (+10 more)

### Community 100 - "services/index.ts"
Cohesion: 0.25
Nodes (4): mockConnectionState, mockDispatch, mockGraphRuns, sendWsMessage()

### Community 101 - "REQUIREMENTS.md"
Cohesion: 0.25
Nodes (7): Adding graphics, API Definition, Description, jobs and pod deletion, jobs list refactoring, KrknTarget CRUD, Multiple targets refactoring

### Community 102 - "1. Create Target"
Cohesion: 0.25
Nodes (8): 1. Create Target, Example 1: Create with Kubeconfig, Example 2: Create with Token, Example 3: Create with Credentials, Example Requests, Request Body, Success Response, Validation Rules

### Community 103 - "5. Delete Target"
Cohesion: 0.25
Nodes (8): 400 Bad Request, 404 Not Found, 500 Internal Server Error, 5. Delete Target, Error Responses, Example Request, Path Parameters, Success Response

### Community 104 - "krknAiWebsocketHandlers.ts"
Cohesion: 0.25
Nodes (11): getPreviewAiRun(), listPreviewAiChildren(), childLogsHandler, childLogsWs, initialLines(), LogSocket, orchestratorLogsHandler, orchestratorLogsWs (+3 more)

### Community 105 - "ScenarioRunDetailModal.tsx"
Cohesion: 0.07
Nodes (25): ReportDownloadButton(), ReportDownloadButtonProps, mockDownloadReportHTML, mockDownloadReportPDF, mockGetReportStatus, ScenarioRunDetailModalProps, categories, defaultProps (+17 more)

### Community 106 - "RegistriesCard"
Cohesion: 0.17
Nodes (4): RegistriesCard(), RegistryForm(), handleSubmit(), validate()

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

### Community 112 - "labels"
Cohesion: 0.08
Nodes (25): nginx.ingress.kubernetes.io/proxy-body-size, nginx.ingress.kubernetes.io/proxy-read-timeout, nginx.ingress.kubernetes.io/proxy-send-timeout, apiVersion, paths, kind, app, app.kubernetes.io/component (+17 more)

### Community 113 - "Agent Instructions"
Cohesion: 0.33
Nodes (5): Agent Instructions, graphify, Landing the Plane (Session Completion), Quick Reference, UI Conventions

### Community 114 - "steps"
Cohesion: 0.08
Nodes (24): concurrency, cancel-in-progress, group, COLOR, jobs, test, name, on (+16 more)

### Community 115 - "FitnessChart.tsx"
Cohesion: 0.36
Nodes (5): FitnessChart(), FitnessChartProps, formatFitness(), getExpandedDomain(), KrknAIFitnessProgression

### Community 116 - "2. API Endpoints Integration"
Cohesion: 0.40
Nodes (5): 2. API Endpoints Integration, GET /clusters, GET /nodes (Optional - for future enhancement), GET /targets/{UUID}, POST /targets

### Community 117 - "6. Non-Functional Requirements"
Cohesion: 0.40
Nodes (5): 6.1 Performance, 6.2 Accessibility, 6.3 Error Resilience, 6.4 Browser Support, 6. Non-Functional Requirements

### Community 118 - "description"
Cohesion: 0.50
Nodes (4): description, job logs, job status, scenarios/run

### Community 119 - "useNotifications"
Cohesion: 0.10
Nodes (20): RunWorkflowModal(), handleResiliencyConfigConfirm(), handleSubmit(), renderModal(), signatureState, signedNode, triggerNode, unsignedNode (+12 more)

### Community 120 - "steps"
Cohesion: 0.09
Nodes (22): name, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, jobs (+14 more)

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

### Community 125 - "components/index.ts"
Cohesion: 0.16
Nodes (9): ActiveRunsModal(), ActiveRunsModalProps, ActiveRunsSummary(), ActiveRunsSummaryProps, ClusterConflictWarning(), ClusterConflictWarningProps, LoadingScreen(), RegistrySelector() (+1 more)

### Community 128 - "krknAiHandlers.ts"
Cohesion: 0.24
Nodes (9): clustersField(), JsonRecord, krknAiHandlers, record(), registryContextField(), requestBody(), stringField(), getPreviewAiConfigFile() (+1 more)

### Community 130 - "labels"
Cohesion: 0.09
Nodes (22): haproxy.router.openshift.io/timeout, apiVersion, kind, app, app.kubernetes.io/component, app.kubernetes.io/name, app.kubernetes.io/part-of, metadata (+14 more)

### Community 132 - "CreateRun"
Cohesion: 0.15
Nodes (20): apiErrorMessage(), ConfigNumberField(), CreateRun(), abortActiveRequest(), handleClusterChange(), handleCreateConfig(), handleLoadConfiguration(), handlePreviousRunChange() (+12 more)

### Community 140 - "AppContext.tsx"
Cohesion: 0.11
Nodes (24): renderApp(), AppContextType, AppProvider(), AppProviderProps, appReducer(), initialState, useAppContext(), renderWithProvider() (+16 more)

### Community 141 - "TriggerNodeEditorModal.tsx"
Cohesion: 0.25
Nodes (8): CONDITION_CONFIG_KEYS, CONDITION_TYPE_BY_FIELD, conditionsFromFlatValues(), isSetValue(), REQUIRED_CONDITION_FIELDS, SHARED_TRIGGER_FIELDS, TRIGGER_TYPE_FIELD_DEFINITION, TriggerConditionForm

### Community 142 - "labels"
Cohesion: 0.11
Nodes (18): apiVersion, kind, app, app.kubernetes.io/component, app.kubernetes.io/name, app.kubernetes.io/part-of, metadata, labels (+10 more)

### Community 143 - "steps"
Cohesion: 0.11
Nodes (17): concurrency, cancel-in-progress, group, jobs, lint-test-build, name, runs-on, steps (+9 more)

### Community 144 - "HealthChecksEditor.tsx"
Cohesion: 0.18
Nodes (13): HealthCheckDraft, createHealthCheck(), HealthCheckField(), HealthCheckFieldDescriptor, healthCheckFieldId(), HealthCheckFieldKey, healthCheckFields, HealthChecksEditor() (+5 more)

### Community 145 - "App.test.tsx"
Cohesion: 0.20
Nodes (8): appMocks, routerState, JobsListProps, studioLeaveGuard, JobConfigResponse, RerunIntent, ScenarioRunState, buildRerunIntent()

### Community 146 - "WizardStepper"
Cohesion: 0.11
Nodes (9): RegistrySelectorStep(), StudioNodeEditorModalComponent(), StudioNodeEditorModalProps, WizardStepConfig, WizardStepper(), handleContentKeyDown(), WizardStepperProps, StudioNodeFileMounts (+1 more)

### Community 147 - "stale.yml"
Cohesion: 0.12
Nodes (15): concurrency, cancel-in-progress, group, jobs, stale, name, on, schedule (+7 more)

### Community 148 - "KrknAIRunSummary"
Cohesion: 0.25
Nodes (8): ResultsDownloadButton(), ResultsDownloadButtonProps, completeSummary, useKrknAIResultsDownload(), UseKrknAIResultsDownloadOptions, krknAiApi, KrknAIRunPhase, KrknAIRunSummary

### Community 149 - "targetAvailability.ts"
Cohesion: 0.11
Nodes (24): executeCommand(), handleKeyDown(), findDiscoveredCluster(), formatClusterCheckedAt(), isClusterUnavailable(), normalizeClusterApiUrl(), Discovered, describeDiscoveredCluster() (+16 more)

### Community 150 - "EditGroupModal"
Cohesion: 0.42
Nodes (8): EditGroupModal(), checkDuplicateClusters(), checkRunOrCancelWithoutView(), handleConfirmDuplicates(), handleConfirmRunWithoutView(), handleSubmit(), performSubmit(), validateForm()

### Community 151 - "JobsList"
Cohesion: 0.14
Nodes (6): JobsList(), getRunCategories(), handleSort(), handleToggleRunCategory(), renderSortableHeader(), runCategoryKey()

### Community 152 - "Studio/WorkflowDetailsPanel.test.tsx"
Cohesion: 0.25
Nodes (6): baseSavedWorkflow, baseWorkflow, mockSetIsEditingDetails, mockSetSavedWorkflow, mockShowError, mockShowSuccess

### Community 153 - "TargetsList"
Cohesion: 0.16
Nodes (6): TargetForm(), getClusterNameError(), handleSubmit(), validate(), TargetsList(), renderWithTargets()

### Community 154 - "needs-rebase.yml"
Cohesion: 0.14
Nodes (13): jobs, rebase, name, on, pull_request_target, push, permissions, contents (+5 more)

### Community 155 - "EditorRemovals.test.tsx"
Cohesion: 0.22
Nodes (4): Editors(), FitnessFunctionEditor(), closeEditor(), saveItem()

### Community 156 - "JobsList.tsx"
Cohesion: 0.17
Nodes (10): JobDiagnosticAlert(), JobDiagnosticAlertProps, GRAPH_RUN_TERMINAL_PHASES, rollbackProgress(), RunSortColumn, toUnifiedRunItem(), UnifiedRunItem, GraphRunSummary (+2 more)

### Community 157 - "VisualizeInstallCard"
Cohesion: 0.15
Nodes (6): ErrorDisplay(), ErrorDisplayProps, StatusBadge(), VisualizeInstallCard(), VisualizeInstallForm(), AppError

### Community 158 - "RunCategoryActions"
Cohesion: 0.38
Nodes (5): renderRunActions(), RunCategoryActions(), handleOpenChange(), handleScenarioReplay(), handleWorkflowReplay()

### Community 159 - "ClusterComponentsEditor.tsx"
Cohesion: 0.22
Nodes (12): ClusterComponentsEditor(), setAllNamespacesEnabled(), toggleEnabled(), ClusterComponentsEditorProps, ComponentLocation, NamespaceComponent, withDisabledFlag(), withNamespaceDisabled() (+4 more)

### Community 160 - "CreateRun.tsx"
Cohesion: 0.18
Nodes (10): ClusterOption, ConfigNumberFieldProps, ConfigurationSection, ConfigurationSectionId, configurationSections, CreateRunProps, SavedConfig, NamespaceSelector() (+2 more)

### Community 161 - "UsersCard"
Cohesion: 0.08
Nodes (10): ChangePasswordForm(), handleSubmit(), validate(), GroupsCard(), UserManagement(), UsersCard(), handleConfirmDelete(), handleFormSubmit() (+2 more)

### Community 162 - "slash-to-add-label.yml"
Cohesion: 0.18
Nodes (10): permissions, uses, types, jobs, add-label, name, on, issue_comment (+2 more)

### Community 163 - "ResiliencyScoreModal.tsx"
Cohesion: 0.39
Nodes (6): ResiliencyScoreModal(), handleBaselineChange(), handleConfirm(), handleMountPathChange(), validateBaseline(), validateMountPath()

### Community 164 - "ManagedFileSelect.tsx"
Cohesion: 0.27
Nodes (9): CategoryStripe(), CategoryStripeProps, CategoryTooltipContent(), getCategoryStripeGradient(), TooltipPosition, ManagedFileSelect(), ManagedFileSelectBase(), ManagedFileSelectWithFetchedCategories() (+1 more)

### Community 165 - "ScenariosList.tsx"
Cohesion: 0.07
Nodes (23): ScenariosList(), handleConfigureScenario(), proceedToConfigureScenario(), SortOption, SignatureStatusIcon(), SignatureStatusIconProps, statusDetails, ScenariosListStep() (+15 more)

### Community 166 - "ClusterPermissionsTable.tsx"
Cohesion: 0.14
Nodes (14): ClusterHealthIndicator(), ClusterHealthIndicatorProps, healthStatusDetails, ClusterOfflineIndicator(), ClusterOfflineIndicatorProps, formatCheckedAt(), Action, ClusterPermissionsTable() (+6 more)

### Community 167 - "useCategoryManagementPage"
Cohesion: 0.31
Nodes (5): useCategoryManagementPage(), closeForm(), handleDeleteCategory(), handleFormSuccess(), openForm()

### Community 168 - "CreateGroupModal"
Cohesion: 0.50
Nodes (8): CreateGroupModal(), checkDuplicateClusters(), checkRunOrCancelWithoutView(), handleConfirmDuplicates(), handleConfirmRunWithoutView(), handleSubmit(), performSubmit(), validate()

### Community 169 - "KrknAIScenarioDetail"
Cohesion: 0.25
Nodes (11): RunDetailProps, KrknAIRunListEntry, RunListProps, ScenarioExplorerProps, KrknAiArchiveSnapshot, PreviewKrknAIRun, KrknAIRunResource, KrknAIScenarioDetail (+3 more)

### Community 170 - "LogViewer"
Cohesion: 0.39
Nodes (6): LogViewer(), generateStyledHtml(), handleDownloadHtml(), handleDownloadJson(), handleDownloadText(), triggerDownload()

### Community 171 - "FileForm"
Cohesion: 0.26
Nodes (10): FileForm(), handleSubmit(), loadFile(), validate(), DisplayedFileType, displayedFileType(), FileTypeLabelColor, isValidFileType() (+2 more)

### Community 172 - "Settings"
Cohesion: 0.18
Nodes (5): ElasticsearchConfigsCard(), Settings(), SignatureVerificationSettings(), handleChange(), updateSetting()

### Community 173 - "FitnessFunctionEditor.tsx"
Cohesion: 0.43
Nodes (5): ConfigValidationErrors, EditableConfigDraft, FitnessItemDraft, FitnessFunctionEditorProps, HealthChecksEditorProps

### Community 174 - "Test connection"
Cohesion: 0.29
Nodes (6): DELETE methods, Install wscat, job deletion, Refactoring action items, /scenarios/run/{jobId}, Test connection

### Community 175 - "ClusterOptionInput"
Cohesion: 0.46
Nodes (8): ClusterOptionInput(), chooseOption(), closeOptions(), handleInputChange(), handleInputKeyDown(), openOptions(), selectedListNames(), Field()

### Community 176 - "react-router-dom"
Cohesion: 0.36
Nodes (5): react-router-dom, AppRouter(), RegistrationCheck(), renderRegistrationCheck(), authService

### Community 177 - "vite"
Cohesion: 0.40
Nodes (4): vite@^5.0.8, @vitejs/plugin-react@^4.2.1, vite, @vitejs/plugin-react

### Community 178 - "FileInfo"
Cohesion: 0.33
Nodes (7): FileFormProps, FileFormModal(), FileFormModalProps, FileManagementPage(), FilesTableProps, ManagedFileSelectProps, FileInfo

### Community 179 - "StudioNodeEditorModal.test.tsx"
Cohesion: 0.28
Nodes (3): renderEditor(), scenarioConfigMockState, useScenariosFetch()

### Community 180 - "useFileManagementPage"
Cohesion: 0.36
Nodes (5): useFileManagementPage(), closeFileForm(), handleDeleteFile(), handleFileFormSuccess(), openFileForm()

### Community 181 - "LoadWorkflowSelect.tsx"
Cohesion: 0.36
Nodes (4): LoadWorkflowSelect(), WorkflowInfo, optionLabelCollator, sortByLabel()

### Community 182 - "LogTerminal.tsx"
Cohesion: 0.33
Nodes (5): anser@^2.3.5, anser, LogLine, LogTerminal, LogTerminalProps

### Community 183 - "ResiliencyScoreBox.tsx"
Cohesion: 0.48
Nodes (5): ResiliencyScoreBox(), ResiliencyScoreBoxProps, ResiliencyScoreNA(), ResiliencyScoreTooltipProps, GraphClusterScore

### Community 184 - "TriggerNodeEditorModal"
Cohesion: 0.29
Nodes (4): conditionFromConfig(), renderModal(), wrapper(), TriggerNodeEditorModal()

### Community 186 - "WorkflowDetailsPanel"
Cohesion: 0.47
Nodes (5): WorkflowDetailsPanel(), formatTimestamp(), renderEditable(), renderReadOnly(), validate()

### Community 188 - "startScenarioReplay"
Cohesion: 0.67
Nodes (3): handleWorkflowCancel(), startScenarioReplay(), releaseReplayTarget()

## Knowledge Gaps
- **2 isolated node(s):** `RFC-1123`, `RFC-1123`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1478 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `operatorApi.ts`, `ClusterMultiSelector.tsx`, `krknAiState.ts`, `@patternfly/react-core`, `elasticsearchApi.ts`, `websocketService.ts`, `handlers.ts`, `AppContext.tsx`, `ResiliencyHistoryPage.tsx`, `App.test.tsx`, `WizardStepper`, `App.tsx`, `KrknAIRunSummary`, `RollbackMenuAction.tsx`, `NodeDetailModal.tsx`, `CategoryResponse`, `ElasticsearchDataView.tsx`, `Studio/WorkflowDetailsPanel.test.tsx`, `VisualizeInstallCard`, `IdentityManagement.tsx`, `targetAvailability.ts`, `ElasticsearchAlertsTab.tsx`, `@patternfly/react-core`, `ResiliencyHistoryConfigurationTooltip.tsx`, `UsersCard`, `authService.ts`, `package.json`, `ScenariosList.tsx`, `ClusterPermissionsTable.tsx`, `websocketHandlers.ts`, `WorkspacesCard.tsx`, `registriesApi.ts`, `FileForm`, `AuthContext.tsx`, `cloudProviderUtils.ts`, `components/JobsList.test.tsx`, `react-router-dom`, `graphRunsApi.ts`, `devDependencies`, `StudioNodeEditorModal.test.tsx`, `componentsApi.ts`, `GraphRunDetail.test.tsx`, `ResiliencyScoreBox.tsx`, `Studio.tsx`, `FileForm.test.tsx`, `VisualizeInstallCard.tsx`, `workflowsApi.test.ts`, `LoadWorkflowSelect.tsx`, `triggerSecrets.test.ts`, `BaseApiClient`, `FilesTable.tsx`, `KrknAIPage.test.tsx`, `useScenarioRunsPoller.ts`, `studioImport.ts`, `useKrknAIOrigins.ts`, `krknAiArchive.ts`, `index.tsx`, `clusterParameterOptions.ts`, `resiliency.ts`, `ScenarioHealthCharts.tsx`, `react`, `backupRestoreApi.ts`, `resiliencyHistoryUtils.ts`, `GraphRunDetail.tsx`, `useWebSocket.test.tsx`, `ScenarioDetail.tsx`, `Login.tsx`, `UserManagement.test.tsx`, `schemaParser.ts`, `useClusterDiscovery.ts`, `ScenarioDetail.test.tsx`, `services/index.ts`, `ScenarioRunDetailModal.tsx`, `useNotifications`, `components/index.ts`, `@testing-library/jest-dom`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **What connects `RFC-1123`, `RFC-1123` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `configModel.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14761904761904762 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `operatorApi.ts`, `ClusterMultiSelector.tsx`, `BackupRestoreCard.tsx`, `@patternfly/react-core`, `vitest`, `websocketService.ts`, `AppContext.tsx`, `TriggerNodeEditorModal.tsx`, `CloudCredentialsCard.tsx`, `provider.ts`, `HealthChecksEditor.tsx`, `GraphRunDetail.tsx`, `App.tsx`, `ResiliencyHistoryPage.tsx`, `RollbackMenuAction.tsx`, `NodeDetailModal.tsx`, `WizardStepper`, `CategoryResponse`, `ElasticsearchDataView.tsx`, `IdentityManagement.tsx`, `KrknAIRunSummary`, `ElasticsearchAlertsTab.tsx`, `JobsList.tsx`, `CreateRun.tsx`, `ResiliencyHistoryConfigurationTooltip.tsx`, `@patternfly/react-core`, `UsersCard`, `package.json`, `ManagedFileSelect.tsx`, `RunDetail.tsx`, `ScenariosList.tsx`, `WorkspacesCard.tsx`, `registriesApi.ts`, `AuthContext.tsx`, `FitnessFunctionEditor.tsx`, `ScenarioExplorer.tsx`, `react-router-dom`, `RunList.tsx`, `StudioNodeEditorModal.test.tsx`, `componentsApi.ts`, `LogTerminal.tsx`, `ResiliencyScoreBox.tsx`, `LoadWorkflowSelect.tsx`, `Studio.tsx`, `VisualizeInstallCard.tsx`, `dependencies`, `ScenarioConfigStep.tsx`, `@patternfly/react-table`, `FilesTable.tsx`, `useScenarioRunsPoller.ts`, `useKrknAIOrigins.ts`, `index.tsx`, `clusterParameterOptions.ts`, `ScenarioHealthCharts.tsx`, `App.tsx`, `ResiliencyHistoryChart.tsx`, `ScenarioDetail.tsx`, `Login.tsx`, `useClusterDiscovery.ts`, `ScenarioDetail.test.tsx`, `ScenarioRunDetailModal.tsx`, `useNotifications`, `components/index.ts`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Should `operatorApi.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.03418803418803419 - nodes in this community are weakly interconnected._
- **Why does `@patternfly/react-core` connect `@patternfly/react-core` to `operatorApi.ts`, `ClusterMultiSelector.tsx`, `BackupRestoreCard.tsx`, `websocketService.ts`, `TriggerNodeEditorModal.tsx`, `CloudCredentialsCard.tsx`, `provider.ts`, `HealthChecksEditor.tsx`, `GraphRunDetail.tsx`, `App.tsx`, `ResiliencyHistoryPage.tsx`, `KrknAIRunSummary`, `NodeDetailModal.tsx`, `RollbackMenuAction.tsx`, `CategoryResponse`, `ElasticsearchDataView.tsx`, `IdentityManagement.tsx`, `WizardStepper`, `ElasticsearchAlertsTab.tsx`, `JobsList.tsx`, `VisualizeInstallCard`, `ClusterComponentsEditor.tsx`, `CreateRun.tsx`, `ResiliencyHistoryConfigurationTooltip.tsx`, `@patternfly/react-core`, `package.json`, `RunDetail.tsx`, `ClusterPermissionsTable.tsx`, `ManagedFileSelect.tsx`, `WorkspacesCard.tsx`, `ScenariosList.tsx`, `registriesApi.ts`, `AuthContext.tsx`, `FitnessFunctionEditor.tsx`, `ScenarioExplorer.tsx`, `react-router-dom`, `FileInfo`, `RunList.tsx`, `componentsApi.ts`, `LoadWorkflowSelect.tsx`, `ResiliencyScoreBox.tsx`, `Studio.tsx`, `VisualizeInstallCard.tsx`, `dependencies`, `ScenarioConfigStep.tsx`, `@patternfly/react-table`, `FilesTable.tsx`, `index.tsx`, `resiliency.ts`, `ScenarioHealthCharts.tsx`, `react`, `App.tsx`, `ResiliencyHistoryChart.tsx`, `ScenarioDetail.tsx`, `Login.tsx`, `useClusterDiscovery.ts`, `ScenarioRunDetailModal.tsx`, `useNotifications`, `components/index.ts`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `krknAiState.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09856035437430787 - nodes in this community are weakly interconnected._