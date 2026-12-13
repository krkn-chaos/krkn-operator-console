# Graph Report - krkn-operator-console  (2026-12-22)

## Corpus Check
- 477 files · ~378,109 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: (none) 8, .jsonl 2, .example 1)

## Summary
- 3590 nodes · 8747 edges · 173 communities (156 shown, 17 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 69 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1ef60231`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- configModel.ts
- operatorApi.ts
- components/index.ts
- krknAiState.ts
- RegistriesCard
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
- JobsList.tsx
- Provider Configuration API Specification
- CategoryResponse
- ElasticsearchDataView
- IdentityManagement.tsx
- Studio/WorkflowDetailsPanel.test.tsx
- ElasticsearchAlertsTab.tsx
- krknAiApi.ts
- App.tsx
- ScenarioDetail.tsx
- AuthService
- @patternfly/react-core
- ResiliencyHistoryPage.test.tsx
- containers
- Frontend Authentication Tasks - Import Guide
- package.json
- RunDetail.tsx
- websocketHandlers.ts
- WebSocketService
- WorkspacesCard.tsx
- containers
- registriesApi.ts
- detectCircularDependencies
- authService.ts
- ScenarioExplorer.tsx
- cloudProviderUtils.ts
- components/JobsList.test.tsx
- graphRunsApi.ts
- CLAUDE.md - Project Instructions
- with
- devDependencies
- Deployment Scripts
- componentsApi.ts
- GraphRunDetail.test.tsx
- Studio/index.ts
- VisualizeInstallCard.tsx
- KrknAIApiClient
- workflowsApi.test.ts
- compilerOptions
- Krkn Operator Console - Architecture
- dependencies
- Krkn Operator Console - Requirements
- ScenarioConfigStep.fileMounts.test.tsx
- ScenarioRunDetailModal.tsx
- BaseApiClient
- FilesTable.tsx
- KrknAIPage.test.tsx
- useScenarioRunsPoller.ts
- with
- ResiliencyHistoryChart.tsx
- useKrknAIOrigins.ts
- krknAiArchive.ts
- UI Style Guide
- index.tsx
- clusterParameterOptions.ts
- resiliency.ts
- ScenarioHealthCharts.tsx
- with
- @patternfly/react-core
- TargetResponse
- MockWebSocket
- scripts
- KrknOperatorTarget CRUD API - Frontend Requirements
- backupRestoreApi.ts
- CreateRun.tsx
- steps
- useWebSocket.test.tsx
- IdentityManagement.tsx
- ScenarioDetail.tsx
- RunList.tsx
- labels
- UserManagement.test.tsx
- steps
- mockServiceWorker.js
- Development
- Functional Requirements
- config.ts
- 4. Update Target
- operatorApi.ts
- steps
- REQUIREMENTS.md
- 1. Create Target
- 5. Delete Target
- labels
- ScenarioRunDetailModal.tsx
- RegistriesCard
- compilerOptions
- 2. List Targets
- 3. Get Target by UUID
- Error Responses
- FAQ
- labels
- Agent Instructions
- CreateRun
- FitnessChart.tsx
- 2. API Endpoints Integration
- 6. Non-Functional Requirements
- description
- RunCategoryActions
- OIDC_KEYCLOAK_TEST.md
- allowScripts
- 3. UI Components
- 7. Deployment
- 9. Testing Requirements
- ViewGroupMembersModal
- @testing-library/jest-dom
- TARGET_PROVIDER_CONFIG_SPEC.md
- krknAiHandlers.ts
- KrknAIApiClient
- labels
- vite-env.d.ts
- App
- build-and-push.sh
- deploy-k8s.sh
- dev-setup.sh
- logs.sh
- test-local-docker.sh
- undeploy-k8s.sh
- TargetsList
- RunWorkflowModal.tsx
- steps
- HealthChecksEditor.tsx
- stale.yml
- checkStudioGuard
- ManagedFileSelect.tsx
- UsersCard
- ResiliencyHistoryConfigurationTooltip.tsx
- needs-rebase.yml
- ClusterComponentsEditor.tsx
- usePagination
- ScenariosRequest
- GraphRunDetail.test.tsx
- react
- BaseApiClient
- slash-to-add-label.yml
- useScenarioRunDetail.test.tsx
- FitnessFunctionEditor
- TargetForm.tsx
- EditGroupModal
- fileType.ts
- CreateGroupModal
- FileForm
- useFileManagementPage
- Test connection
- updateConfigDocument
- LoadingScreen
- vite
- FileInfo
- handleNavigateToHome
- handleNavigateToTerminal
- handleNavigateToVisualize

## God Nodes (most connected - your core abstractions)
1. `vitest` - 181 edges
2. `react` - 141 edges
3. `@testing-library/react` - 122 edges
4. `@patternfly/react-core` - 121 edges
5. `operatorApi` - 94 edges
6. `@patternfly/react-icons` - 74 edges
7. `@testing-library/user-event` - 74 edges
8. `useNotifications()` - 73 edges
9. `OperatorApiClient` - 50 edges
10. `App()` - 45 edges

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

## Communities (173 total, 17 thin omitted)

### Community 0 - "configModel.ts"
Cohesion: 0.15
Nodes (17): componentData(), ConfigValidationErrors, createEditableConfigDraft(), EditableConfigDraft, FitnessItemDraft, FitnessValueType, GeneticSettingsDraft, numericError() (+9 more)

### Community 1 - "operatorApi.ts"
Cohesion: 0.05
Nodes (15): OperatorApiClient, AvailableFilesResponse, CategoriesListResponse, CategoryEntityAssociationResponse, ClustersResponse, DeleteCategoryResponse, DeleteFileResponse, FileResponse (+7 more)

### Community 2 - "components/index.ts"
Cohesion: 0.24
Nodes (9): ActiveRunsModal(), ActiveRunsModalProps, ActiveRunsSummary(), ActiveRunsSummaryProps, AdminOnly(), AdminOnlyProps, ClusterConflictWarning(), ClusterConflictWarningProps (+1 more)

### Community 3 - "krknAiState.ts"
Cohesion: 0.11
Nodes (37): yaml, buildState(), capturePartialMeasurements(), clone(), commitScenario(), configFiles, configs, createPreviewAiRun() (+29 more)

### Community 4 - "RegistriesCard"
Cohesion: 0.17
Nodes (4): RegistriesCard(), RegistryForm(), handleSubmit(), validate()

### Community 5 - "@patternfly/react-core"
Cohesion: 0.13
Nodes (16): AddMembersModalProps, EditGroupModalProps, GroupsCardProps, RegistryFormProps, RFC-1123, mockGroups, UsersCardProps, ViewGroupMembersModalProps (+8 more)

### Community 6 - "resiliencyHistoryReport.ts"
Cohesion: 0.12
Nodes (45): jspdf, addPageFooters(), buildResiliencyHistoryPdf(), buildSnapshotRows(), clusterDisplayName(), collectConfigurations(), COLORS, ConfigurationRunType (+37 more)

### Community 7 - "vitest"
Cohesion: 0.08
Nodes (20): @testing-library/react, @testing-library/user-event, vitest, makeRect(), filesResponse, mockAvailableFiles, mockCategories, mocks (+12 more)

### Community 8 - "elasticsearchApi.ts"
Cohesion: 0.07
Nodes (26): @patternfly/react-table, config, result, showError, configEntryCellStyle, ElasticsearchConfigForm(), ElasticsearchConfigFormProps, ElasticsearchConfigsCard() (+18 more)

### Community 9 - "websocketService.ts"
Cohesion: 0.09
Nodes (36): LogViewerProps, mockConnectionState, mockDispatch, mockGraphRuns, sendWsMessage(), graphJob, mockConnectionState, scenarioJob (+28 more)

### Community 10 - "API Documentation"
Cohesion: 0.05
Nodes (37): 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 500 Internal Server Error, API Documentation, Authentication (+29 more)

### Community 11 - "handlers.ts"
Cohesion: 0.07
Nodes (30): msw, enablePreviewMode(), worker, handlers, mockCategories, mockClusters, mockDummyWorkflowDetail, mockFiles (+22 more)

### Community 12 - "Completed Tasks"
Cohesion: 0.05
Nodes (36): API Integration, Architecture Summary, Completed Tasks, Components Created, Components Updated, Features Added, Features Added, Immediate Next Actions (+28 more)

### Community 13 - "API Endpoints"
Cohesion: 0.05
Nodes (37): Access Control, Access Control, Account Features, Admin Role, Advanced User Management, API Endpoints, Audit and Compliance, Base URL (+29 more)

### Community 14 - "CloudCredentialsCard.tsx"
Cohesion: 0.07
Nodes (31): CloudCredentialForm(), buildProviderFields(), handleSubmit(), validateGcpJson(), CloudCredentialFormProps, CloudCredentialsCard(), credentialAccessLabel(), credentialsCellStyle (+23 more)

### Community 15 - "provider.ts"
Cohesion: 0.10
Nodes (27): ProviderConfigTabProps, pollConfigStatus(), ProvidersApi, providersApi, FieldType, CreateProviderConfigResponse, CustomSchemaField, GetProviderConfigResponse (+19 more)

### Community 16 - "ResiliencyHistoryPage.tsx"
Cohesion: 0.11
Nodes (27): history, AppliedFilters, clusterIdentity(), ClusterOption, hasHistoryData(), ResiliencyHistoryPage(), applyFilters(), exportPdf() (+19 more)

### Community 17 - "GraphRunDetail.tsx"
Cohesion: 0.06
Nodes (58): handleReplayWorkflow(), ClusterScoresSection(), getLayoutedElements(), GraphRunDetail(), handleExport(), GraphRunDetailProps, nodeTypes, ScenarioNode() (+50 more)

### Community 18 - "App.tsx"
Cohesion: 0.13
Nodes (18): ChangePasswordFormProps, UserDetails(), UserDetailsProps, UserForm(), handleSubmit(), validate(), UserFormProps, fetchJson() (+10 more)

### Community 19 - "VisualizeInstallCard"
Cohesion: 0.04
Nodes (60): buildClusterConfigRows(), buildPodRecoveryData(), ClusterConfigTable(), displayValue(), FILTER_CATEGORIES, findExpectedRecoveryTime(), flattenEntries(), NODE_SUMMARY_COLUMNS (+52 more)

### Community 20 - "RollbackMenuAction.tsx"
Cohesion: 0.11
Nodes (19): RollbackActions(), RollbackActionsProps, canExecuteRollback(), RollbackAttempt, RollbackConfirmation(), RollbackMenuAction(), RollbackMenuActionProps, job (+11 more)

### Community 21 - "JobsList.tsx"
Cohesion: 0.06
Nodes (24): GRAPH_RUN_TERMINAL_PHASES, JobsList(), getRunCategories(), handleSort(), handleToggleRunCategory(), renderSortableHeader(), runCategoryKey(), JobsListProps (+16 more)

### Community 22 - "Provider Configuration API Specification"
Cohesion: 0.06
Nodes (30): 1. List Available Providers (Optional), 1. List Providers, 2. Create Config Request, 2. Get Provider Config Status, 2. Update Provider Status, 3. Create Provider Config Request, 3. Poll for Completion, 3. Update Provider Configuration (+22 more)

### Community 23 - "CategoryResponse"
Cohesion: 0.11
Nodes (31): CategoryFormProps, ClusterAwareField(), ClusterAwareFieldProps, ClusterOptionInputProps, DynamicFormBuilderProps, DynamicFormBuilderWithTracking(), renderField(), DynamicFormBuilderWithTrackingProps (+23 more)

### Community 24 - "ElasticsearchDataView"
Cohesion: 0.22
Nodes (15): ElasticsearchDataView(), buildFilters(), executeQuery(), handleCategoryChange(), handleRunInlineQuery(), handleRunQuery(), handleSort(), handleValueSelectOpenChange() (+7 more)

### Community 25 - "IdentityManagement.tsx"
Cohesion: 0.16
Nodes (12): AccountLoadState(), failure(), hasMapping(), IdentityManagement(), confirmAction(), confirmMapping(), loadMoreRemoteGroups(), saveMapping() (+4 more)

### Community 26 - "Studio/WorkflowDetailsPanel.test.tsx"
Cohesion: 0.16
Nodes (12): baseSavedWorkflow, baseWorkflow, mockSetIsEditingDetails, mockSetSavedWorkflow, mockShowError, mockShowSuccess, WorkflowDetailsPanel(), formatTimestamp() (+4 more)

### Community 27 - "ElasticsearchAlertsTab.tsx"
Cohesion: 0.11
Nodes (27): ALERT_FILTER_OPTIONS, alertSeverity(), alertSeverityColor(), AlertSortColumn, alertSummaryField(), ElasticsearchAlertsTab(), removeFilters(), runQuery() (+19 more)

### Community 28 - "krknAiApi.ts"
Cohesion: 0.11
Nodes (26): RunDetailProps, ScenarioExplorerProps, KrknAiArchiveSnapshot, SeedFixture, KrknAIApiRequestOptions, KrknAIArtifactStatus, KrknAIConfigRequest, KrknAIConfigResponse (+18 more)

### Community 29 - "App.tsx"
Cohesion: 0.05
Nodes (35): Phase 4: Custom Hooks ✅, appMocks, renderApp(), routerState, ProviderConfigTab(), RegistrySelector(), Form(), roleState (+27 more)

### Community 30 - "ScenarioDetail.tsx"
Cohesion: 0.06
Nodes (48): DynamicFormBuilder(), renderField(), ScrollableFieldGroup(), readFileAsBase64(), ScenarioDetail(), applyCloudCredential(), executeScenarioRun(), handleConflictContinue() (+40 more)

### Community 31 - "AuthService"
Cohesion: 0.13
Nodes (10): AuthState, AuthService, AuthSession, AuthSessionRecord, clearAuthStorage(), emptySession(), hasLegacyAuth(), parseCookieSession() (+2 more)

### Community 32 - "@patternfly/react-core"
Cohesion: 0.09
Nodes (15): reactflow, DeletableEdge(), edgeTypes, nodeTypes, StudioCanvasProps, StudioNode(), formatValue(), StudioNodeConfigModal() (+7 more)

### Community 33 - "ResiliencyHistoryPage.test.tsx"
Cohesion: 0.14
Nodes (14): emptyHistory, mocks, multiHistory, populatedHistory, renderPage(), queryResult, cacheSet(), configCache (+6 more)

### Community 34 - "containers"
Cohesion: 0.05
Nodes (46): apiVersion, image, imagePullPolicy, livenessProbe, name, ports, readinessProbe, resources (+38 more)

### Community 35 - "Frontend Authentication Tasks - Import Guide"
Cohesion: 0.08
Nodes (24): 1. Initialize Beads (if not already done), 2. Import the Frontend Tasks, 3. Verify Import, API Reference, Documentation, Frontend Authentication Tasks - Import Guide, Need Help?, Notes (+16 more)

### Community 36 - "package.json"
Cohesion: 0.13
Nodes (14): anser@^2.3.5, @types/react@^18.2.43, @types/react-router-dom@^5.3.3, @typescript-eslint/eslint-plugin@^6.14.0, msw, workerDirectory, name, private (+6 more)

### Community 37 - "RunDetail.tsx"
Cohesion: 0.11
Nodes (29): FitnessValue(), errorText(), isActive(), KrknAIPage(), mergeSummaryIntoRun(), phaseOf(), MetadataPanel(), MetadataPanelProps (+21 more)

### Community 38 - "websocketHandlers.ts"
Cohesion: 0.10
Nodes (19): krknAiWebsocketHandlers, server, server, createRunsMessage(), dashboardHandler, dashboardWs, getMockLogLines(), graphrunsHandler (+11 more)

### Community 39 - "WebSocketService"
Cohesion: 0.14
Nodes (4): WebSocketService, ConnectionStateHandler, ManagedConnection, MessageHandler

### Community 40 - "WorkspacesCard.tsx"
Cohesion: 0.11
Nodes (18): RollbackWorkspaceWarning(), RollbackWorkspaceWarningProps, roleState, NodeMetadataStepProps, isDnsSubdomain(), sample, WorkspacesCard(), loadEligiblePVCs() (+10 more)

### Community 41 - "containers"
Cohesion: 0.28
Nodes (9): CategoriesTable(), CategoriesTableProps, CategoryForm(), handleSubmit(), validate(), CategoryFormModal(), CategoryFormModalProps, CategoryManagementPage() (+1 more)

### Community 42 - "registriesApi.ts"
Cohesion: 0.15
Nodes (14): RegistrySelectorStepProps, RegistriesApi, registriesApi, RFC-1123, fetchJson(), mockFetchJson, AvailableRegistriesResponse, AvailableRegistry (+6 more)

### Community 43 - "detectCircularDependencies"
Cohesion: 0.08
Nodes (31): Studio(), handleDiscardAutosave(), handleResumeAutosave(), clearAutosave(), loadAutosave(), saveAutosave(), workflow, buildValidatedGraph() (+23 more)

### Community 44 - "authService.ts"
Cohesion: 0.07
Nodes (44): react-router-dom, AppRouter(), ProtectedRoute(), ProtectedRouteProps, AuthAction, AuthContext, AuthContextValue, AuthProvider() (+36 more)

### Community 45 - "ScenarioExplorer.tsx"
Cohesion: 0.20
Nodes (22): CalculationStatus(), CancelledFitnessValue(), columns, displayValue(), formatFitness(), isBaselineScenario(), isCalculationPending(), isGenerationFinalized() (+14 more)

### Community 46 - "cloudProviderUtils.ts"
Cohesion: 0.10
Nodes (15): ScenariosList(), handleConfigureScenario(), proceedToConfigureScenario(), SortOption, SignatureStatusIcon(), SignatureStatusIconProps, statusDetails, ScenariosListStep() (+7 more)

### Community 47 - "components/JobsList.test.tsx"
Cohesion: 0.12
Nodes (14): defaultProps, makeScenarioJobItem(), makeSortableRunItems(), mockLoadReportStatus, mockRole, noopSet, resetJobsMock(), setMockIsLoading() (+6 more)

### Community 48 - "graphRunsApi.ts"
Cohesion: 0.15
Nodes (10): GraphRunsApiClient, dfs(), fetch(), fetchJson(), mockFetch, mockFetchJson, GraphRunDetail, GraphRunListItem (+2 more)

### Community 49 - "CLAUDE.md - Project Instructions"
Cohesion: 0.10
Nodes (19): Architecture Principles, Before Committing, Before Writing Code, CLAUDE.md - Project Instructions, Code Organization & Reusability, Code Quality Standards, Communication, Critical Rules (+11 more)

### Community 50 - "with"
Cohesion: 0.06
Nodes (35): cancel-in-progress, group, concurrency, if, runs-on, steps, jobs, deploy (+27 more)

### Community 51 - "devDependencies"
Cohesion: 0.10
Nodes (21): devDependencies, eslint@^8.55.0, eslint-plugin-react-hooks@^4.6.0, eslint-plugin-react-refresh@^0.4.5, jsdom@^28.1.0, msw@^2.14.6, @testing-library/react@^16.3.2, @testing-library/user-event@^14.6.1 (+13 more)

### Community 52 - "Deployment Scripts"
Cohesion: 0.11
Nodes (17): `build-and-push.sh`, Common Workflows, `deploy-k8s.sh`, Deployment Scripts, `dev-setup.sh`, 🔧 Development, 🐳 Docker, First Time Deployment (+9 more)

### Community 53 - "componentsApi.ts"
Cohesion: 0.19
Nodes (11): consoleComponentManifest, consoleComponentName, ComponentVersionsAccess(), ComponentVersionsCard(), ComponentVersionsModal(), ComponentVersionsModalProps, ComponentDescription, ComponentManifest (+3 more)

### Community 54 - "GraphRunDetail.test.tsx"
Cohesion: 0.08
Nodes (28): ClusterOptionInput(), chooseOption(), closeOptions(), handleInputChange(), handleInputKeyDown(), openOptions(), selectedListNames(), Field() (+20 more)

### Community 55 - "Studio/index.ts"
Cohesion: 0.09
Nodes (16): NodeMetadataStep(), renderStep(), Harness(), RegistrySelectorStep(), StudioNodeEditorModal, StudioNodeEditorModalComponent(), renderEditor(), scenarioConfigMockState (+8 more)

### Community 56 - "VisualizeInstallCard.tsx"
Cohesion: 0.09
Nodes (19): ErrorDisplay(), ErrorDisplayProps, StatusBadge(), VisualizeInstallCard(), VisualizeInstallForm(), VisualizeInstallFormProps, mockDashboards, mockInstances (+11 more)

### Community 57 - "KrknAIApiClient"
Cohesion: 0.13
Nodes (12): ClusterHealthIndicator(), ClusterHealthIndicatorProps, healthStatusDetails, TerminalContent(), executeCommand(), handleKeyDown(), TerminalContentProps, TerminalDrawer() (+4 more)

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
Cohesion: 0.08
Nodes (24): dependencies, dagre@^0.8.5, jspdf@^4.2.1, @patternfly/patternfly@^5.2.0, @patternfly/react-charts@^7.4.9, @patternfly/react-core@^5.2.0, @patternfly/react-icons@^5.2.0, @patternfly/react-styles@^5.2.0 (+16 more)

### Community 62 - "Krkn Operator Console - Requirements"
Cohesion: 0.14
Nodes (14): API Compatibility, Architecture, Description, Description, description, Krkn Operator Console - Requirements, Notes, Overview (+6 more)

### Community 63 - "ScenarioConfigStep.fileMounts.test.tsx"
Cohesion: 0.20
Nodes (7): EMPTY_TOUCHED, EMPTY_VALUES, Harness(), ScenarioDetailCacheEntry, buildGraph(), ScenarioDetail, StudioNodeFileMounts

### Community 64 - "ScenarioRunDetailModal.tsx"
Cohesion: 0.09
Nodes (19): JobDiagnosticAlert(), JobDiagnosticAlertProps, LogViewer(), generateStyledHtml(), handleDownloadHtml(), handleDownloadJson(), handleDownloadText(), triggerDownload() (+11 more)

### Community 65 - "BaseApiClient"
Cohesion: 0.13
Nodes (14): CONDITION_CONFIG_KEYS, CONDITION_TYPE_BY_FIELD, conditionFromConfig(), conditionsFromFlatValues(), isSetValue(), Props, REQUIRED_CONDITION_FIELDS, SHARED_TRIGGER_FIELDS (+6 more)

### Community 66 - "FilesTable.tsx"
Cohesion: 0.15
Nodes (12): canModifyFile(), FILE_PURPOSE_CONFIG, fileDisplayName(), FilesTable(), MultiFilter(), MultiFilterProps, SortColumn, SortDirection (+4 more)

### Community 67 - "KrknAIPage.test.tsx"
Cohesion: 0.14
Nodes (10): advance(), flushReact(), mockRunResources, mocks, openWizardToConfiguration(), openWizardToPreview(), openWizardToPreviousRuns(), originalHiddenDescriptor (+2 more)

### Community 68 - "useScenarioRunsPoller.ts"
Cohesion: 0.19
Nodes (6): mockConnectionState, mockDispatch, mockScenarioRuns, hasChanges(), TERMINAL_PHASES, useScenarioRunsPoller()

### Community 69 - "with"
Cohesion: 0.07
Nodes (26): name, permissions, runs-on, steps, GH_TOKEN, jobs, build-and-push, name (+18 more)

### Community 70 - "ResiliencyHistoryChart.tsx"
Cohesion: 0.11
Nodes (19): ActiveTooltip, ChartDomain, CLUSTER_COLORS, formatDate(), formatDateTick(), formatDelta(), getFullDomain(), getScoreTicks() (+11 more)

### Community 71 - "useKrknAIOrigins.ts"
Cohesion: 0.20
Nodes (10): mocks, RunFixture, ChildOrigins, errorMessage(), httpStatus(), isOptionalOriginLookupFailure(), labelValue(), useKrknAIOrigins() (+2 more)

### Community 72 - "krknAiArchive.ts"
Cohesion: 0.22
Nodes (13): buildKrknAiArchiveFiles(), crc32(), CRC_TABLE, createKrknAiZipArchive(), jsonFile(), KrknAiArchiveFile, safeFileSegment(), textFile() (+5 more)

### Community 73 - "UI Style Guide"
Cohesion: 0.13
Nodes (15): 1. Buttons & Icons, 2. Loaders & States, 3. Tables, Forms & Modals, 4. Accessibility & general, Button variants, Empty state, Error state, Forms (+7 more)

### Community 74 - "index.tsx"
Cohesion: 0.21
Nodes (11): Handlers, makeHandlers(), renderSidebar(), AppSidebar(), AppSidebarProps, SidebarPFNav(), SIDEBAR_EXPANDED_WIDTH, SIDEBAR_RAIL_WIDTH (+3 more)

### Community 75 - "clusterParameterOptions.ts"
Cohesion: 0.25
Nodes (11): getPreviewAiRun(), listPreviewAiChildren(), childLogsHandler, childLogsWs, initialLines(), LogSocket, orchestratorLogsHandler, orchestratorLogsWs (+3 more)

### Community 76 - "resiliency.ts"
Cohesion: 0.20
Nodes (13): availabilityLabels, findDiscoveredCluster(), formatClusterCheckedAt(), isClusterUnavailable(), normalizeClusterApiUrl(), Discovered, describeDiscoveredCluster(), describeTargetAvailability() (+5 more)

### Community 77 - "ScenarioHealthCharts.tsx"
Cohesion: 0.17
Nodes (12): colors, formatNumber(), MeasuredSample, measurementDetails(), MeasurementField, measurementFields(), MeasurementTooltip(), OutcomeMeasurement() (+4 more)

### Community 78 - "with"
Cohesion: 0.19
Nodes (13): ClusterMultiSelector(), handleSelectAll(), isSelected(), ClusterMultiSelectorProps, clusters, renderSelector(), ClusterOfflineIndicator(), ClusterOfflineIndicatorProps (+5 more)

### Community 79 - "@patternfly/react-core"
Cohesion: 0.09
Nodes (28): @patternfly/react-core, @patternfly/react-icons, react-icons, LoadWorkflowSelect(), defaultContext, mockLoadWorkflow, mockShowError, mockShowSuccess (+20 more)

### Community 80 - "TargetResponse"
Cohesion: 0.23
Nodes (8): Action, ClusterPermissionsTable(), allHaveAction(), hasAction(), ClusterPermissionsTableProps, CreateGroupModalProps, ClusterPermissions, TargetResponse

### Community 82 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, build, build:preview, dev, dev:preview, lint, preview, test (+4 more)

### Community 83 - "KrknOperatorTarget CRUD API - Frontend Requirements"
Cohesion: 0.17
Nodes (12): 🔐 Best Practices, Complete Test Flow, 🔒 Credentials Handling, Endpoints Overview, Example React Hook, Form Validation Example, Frontend Implementation Guide, KrknOperatorTarget CRUD API - Frontend Requirements (+4 more)

### Community 84 - "backupRestoreApi.ts"
Cohesion: 0.08
Nodes (25): ArchiveType, BackupRestoreCard(), handleDownloadBackup(), handleFileChange(), handleRemoteSourceChange(), handleRestoreConfirm(), formatBytes(), getArchiveType() (+17 more)

### Community 85 - "CreateRun.tsx"
Cohesion: 0.18
Nodes (10): ConfigNumberField(), ConfigNumberFieldProps, ConfigurationSection, ConfigurationSectionId, configurationSections, CreateRunProps, SavedConfig, NamespaceSelector() (+2 more)

### Community 86 - "steps"
Cohesion: 0.08
Nodes (25): runs-on, steps, concurrency, cancel-in-progress, group, VITE_BASE_URL, VITE_PREVIEW_MODE, jobs (+17 more)

### Community 87 - "useWebSocket.test.tsx"
Cohesion: 0.17
Nodes (11): mockConnect, mockDisconnect, mockGetState, mockOffMessage, mockOffRawMessage, mockOffStateChange, mockOnMessage, mockOnRawMessage (+3 more)

### Community 88 - "IdentityManagement.tsx"
Cohesion: 0.09
Nodes (13): emptyProvider, PendingIdentityAction, ProviderForm, IdentityApi, identityApi, IdentityBlock, IdentityProvider, IdentityProviderInput (+5 more)

### Community 89 - "ScenarioDetail.tsx"
Cohesion: 0.29
Nodes (10): ALLOWED_COMMANDS, BLOCKED_COMMANDS, BLOCKED_FLAGS, findBlockedFlag(), getAllowedCommands(), hasStreamingFlags(), isWriteCommand(), parseCommand() (+2 more)

### Community 90 - "RunList.tsx"
Cohesion: 0.12
Nodes (17): ResultsDownloadButton(), ResultsDownloadButtonProps, completeSummary, getClusterName(), KrknAIRunListEntry, phaseColor(), RunActionsMenu(), RunList() (+9 more)

### Community 91 - "labels"
Cohesion: 0.08
Nodes (25): nginx.ingress.kubernetes.io/proxy-body-size, nginx.ingress.kubernetes.io/proxy-read-timeout, nginx.ingress.kubernetes.io/proxy-send-timeout, apiVersion, paths, kind, app, app.kubernetes.io/component (+17 more)

### Community 92 - "UserManagement.test.tsx"
Cohesion: 0.18
Nodes (10): mockAuthState, mockCreateUser, mockDeleteUser, mockGetUser, mockIsAdmin, mockListGroups, mockListUsers, mockShowError (+2 more)

### Community 93 - "steps"
Cohesion: 0.08
Nodes (24): concurrency, cancel-in-progress, group, COLOR, jobs, test, name, on (+16 more)

### Community 94 - "mockServiceWorker.js"
Cohesion: 0.36
Nodes (8): activeClientIds, getResponse(), handleRequest(), IS_MOCKED_RESPONSE, resolveMainClient(), respondWithMock(), sendToClient(), serializeRequest()

### Community 95 - "Development"
Cohesion: 0.20
Nodes (9): Development, Environment Variables, Krkn-AI run integration, krkn-operator-console, License, Mock development and PR previews, Other Commands, Prerequisites (+1 more)

### Community 96 - "Functional Requirements"
Cohesion: 0.20
Nodes (10): 10. Future Enhancements (Out of Scope for MVP), 1. Application Initialization Workflow, 4. State Management, 5. Configuration, 8.1 Project Structure, 8.2 Development Commands, 8. Development Workflow, API Service Client (+2 more)

### Community 97 - "config.ts"
Cohesion: 0.36
Nodes (4): config, transformDiscoveredClusters(), useClusterDiscovery(), UseClusterDiscoveryResult

### Community 98 - "4. Update Target"
Cohesion: 0.22
Nodes (9): 400 Bad Request, 404 Not Found, 4. Update Target, 500 Internal Server Error, Error Responses, Example Request, Path Parameters, Request Body (+1 more)

### Community 99 - "operatorApi.ts"
Cohesion: 0.05
Nodes (34): groupsResponse, useCategoryManagementPage(), closeForm(), handleDeleteCategory(), handleFormSuccess(), openForm(), defaultProps, fileFormStyles (+26 more)

### Community 100 - "steps"
Cohesion: 0.09
Nodes (22): name, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, jobs (+14 more)

### Community 101 - "REQUIREMENTS.md"
Cohesion: 0.25
Nodes (7): Adding graphics, API Definition, Description, jobs and pod deletion, jobs list refactoring, KrknTarget CRUD, Multiple targets refactoring

### Community 102 - "1. Create Target"
Cohesion: 0.25
Nodes (8): 1. Create Target, Example 1: Create with Kubeconfig, Example 2: Create with Token, Example 3: Create with Credentials, Example Requests, Request Body, Success Response, Validation Rules

### Community 103 - "5. Delete Target"
Cohesion: 0.25
Nodes (8): 400 Bad Request, 404 Not Found, 500 Internal Server Error, 5. Delete Target, Error Responses, Example Request, Path Parameters, Success Response

### Community 104 - "labels"
Cohesion: 0.09
Nodes (22): haproxy.router.openshift.io/timeout, apiVersion, kind, app, app.kubernetes.io/component, app.kubernetes.io/name, app.kubernetes.io/part-of, metadata (+14 more)

### Community 105 - "ScenarioRunDetailModal.tsx"
Cohesion: 0.14
Nodes (12): categories, defaultProps, mockClosePreview, mockHandleDownload, mockHandlePreview, mockLoad, MockReportReturn, mockReportReturn (+4 more)

### Community 106 - "RegistriesCard"
Cohesion: 0.24
Nodes (6): SignatureVerificationApi, signatureVerificationApi, fetchJson(), mockFetchJson, SignatureVerificationSettingsRequest, SignatureVerificationSettingsResponse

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
Cohesion: 0.24
Nodes (9): clustersField(), JsonRecord, krknAiHandlers, record(), registryContextField(), requestBody(), stringField(), getPreviewAiConfigFile() (+1 more)

### Community 113 - "Agent Instructions"
Cohesion: 0.33
Nodes (5): Agent Instructions, graphify, Landing the Plane (Session Completion), Quick Reference, UI Conventions

### Community 114 - "CreateRun"
Cohesion: 0.16
Nodes (19): apiErrorMessage(), CreateRun(), abortActiveRequest(), handleClusterChange(), handleCreateConfig(), handleLoadConfiguration(), handlePreviousRunChange(), handleRegistryNameChange() (+11 more)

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

### Community 119 - "RunCategoryActions"
Cohesion: 0.12
Nodes (14): renderRunActions(), ReportDownloadButton(), ReportDownloadButtonProps, mockDownloadReportHTML, mockDownloadReportPDF, mockGetReportStatus, RunCategoryActions(), handleOpenChange() (+6 more)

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

### Community 125 - "ViewGroupMembersModal"
Cohesion: 0.28
Nodes (5): AddMembersModal(), ViewGroupMembersModal(), handleConfirmRemove(), handleMembersAdded(), loadMembers()

### Community 128 - "krknAiHandlers.ts"
Cohesion: 0.18
Nodes (10): AppProviderWrapper(), mockBuildResourceUrl, mockConnect, mockDisconnect, mockGetState, mockOffMessage, mockOffStateChange, mockOnMessage (+2 more)

### Community 129 - "KrknAIApiClient"
Cohesion: 0.13
Nodes (3): createKrknAIHttpError(), KrknAIApiClient, KrknAIConfigValidationError

### Community 130 - "labels"
Cohesion: 0.11
Nodes (18): apiVersion, kind, app, app.kubernetes.io/component, app.kubernetes.io/name, app.kubernetes.io/part-of, metadata, labels (+10 more)

### Community 132 - "App"
Cohesion: 0.11
Nodes (4): App(), handleWorkflowCancel(), startScenarioReplay(), releaseReplayTarget()

### Community 140 - "TargetsList"
Cohesion: 0.09
Nodes (12): TargetFormProps, TargetsList(), configuredTarget, mockStartDiscovery, mockUseClusterDiscovery, renderWithTargets(), TargetsApi, targetsApi (+4 more)

### Community 141 - "RunWorkflowModal.tsx"
Cohesion: 0.13
Nodes (16): ResiliencyScoreModal(), handleBaselineChange(), handleConfirm(), validateBaseline(), ResiliencyScoreModalProps, RunWorkflowModal(), handleResiliencyConfigConfirm(), handleSubmit() (+8 more)

### Community 142 - "steps"
Cohesion: 0.11
Nodes (17): concurrency, cancel-in-progress, group, jobs, lint-test-build, name, runs-on, steps (+9 more)

### Community 143 - "HealthChecksEditor.tsx"
Cohesion: 0.18
Nodes (13): HealthCheckDraft, createHealthCheck(), HealthCheckField(), HealthCheckFieldDescriptor, healthCheckFieldId(), HealthCheckFieldKey, healthCheckFields, HealthChecksEditor() (+5 more)

### Community 144 - "stale.yml"
Cohesion: 0.12
Nodes (15): concurrency, cancel-in-progress, group, jobs, stale, name, on, schedule (+7 more)

### Community 145 - "checkStudioGuard"
Cohesion: 0.13
Nodes (8): checkStudioGuard(), handleCreateJob(), handleNavigateToCategories(), handleNavigateToElasticsearchData(), handleNavigateToFiles(), handleNavigateToKrknAI(), handleNavigateToResiliencyHistory(), handleNavigateToSettings()

### Community 146 - "ManagedFileSelect.tsx"
Cohesion: 0.24
Nodes (11): CategoryStripe(), CategoryStripeProps, CategoryTooltipContent(), getCategoryStripeGradient(), TooltipPosition, ManagedFileSelect(), ManagedFileSelectBase(), ManagedFileSelectWithFetchedCategories() (+3 more)

### Community 147 - "UsersCard"
Cohesion: 0.16
Nodes (7): ChangePasswordForm(), handleSubmit(), validate(), UsersCard(), handleConfirmDelete(), handleFormSubmit(), loadUsers()

### Community 148 - "ResiliencyHistoryConfigurationTooltip.tsx"
Cohesion: 0.22
Nodes (9): ConfigRows(), ConfigurationRunType, displayValue(), GraphConfiguration(), GraphNode(), ResiliencyHistoryConfigurationTooltip(), RunConfiguration, ScenarioConfiguration() (+1 more)

### Community 149 - "needs-rebase.yml"
Cohesion: 0.14
Nodes (13): jobs, rebase, name, on, pull_request_target, push, permissions, contents (+5 more)

### Community 150 - "ClusterComponentsEditor.tsx"
Cohesion: 0.22
Nodes (12): ClusterComponentsEditor(), setAllNamespacesEnabled(), toggleEnabled(), ClusterComponentsEditorProps, ComponentLocation, NamespaceComponent, withDisabledFlag(), withNamespaceDisabled() (+4 more)

### Community 152 - "ScenariosRequest"
Cohesion: 0.21
Nodes (8): ScenarioDetailProps, ScenariosListStepProps, UseScenariosFetchResult, mockFetch, ScenarioGlobals, ScenariosRequest, ScenariosResponse, ScenarioTag

### Community 153 - "GraphRunDetail.test.tsx"
Cohesion: 0.15
Nodes (5): mockCreateGraphRun, mockDownloadJson, mockGetGraphRun, mockGetGraphRunConfig, mockGetScenarios

### Community 154 - "react"
Cohesion: 0.29
Nodes (7): react, CategoryMultiSelect(), CategoryMultiSelectProps, categories, Harness(), FormModalProps, CategoryLoadStatus

### Community 155 - "BaseApiClient"
Cohesion: 0.23
Nodes (4): authenticatedFetch(), BaseApiClient, createApiError(), TestApiClient

### Community 156 - "slash-to-add-label.yml"
Cohesion: 0.18
Nodes (10): permissions, uses, types, jobs, add-label, name, on, issue_comment (+2 more)

### Community 157 - "useScenarioRunDetail.test.tsx"
Cohesion: 0.18
Nodes (10): mockBuildResourceUrl, mockConnect, mockDisconnect, mockGetState, mockOffMessage, mockOffStateChange, mockOnMessage, mockOnStateChange (+2 more)

### Community 158 - "FitnessFunctionEditor"
Cohesion: 0.22
Nodes (4): Editors(), FitnessFunctionEditor(), closeEditor(), saveItem()

### Community 159 - "TargetForm.tsx"
Cohesion: 0.29
Nodes (6): TargetForm(), getClusterNameError(), handleSubmit(), validate(), SecretType, isValidKubernetesLabelValue()

### Community 160 - "EditGroupModal"
Cohesion: 0.42
Nodes (8): EditGroupModal(), checkDuplicateClusters(), checkRunOrCancelWithoutView(), handleConfirmDuplicates(), handleConfirmRunWithoutView(), handleSubmit(), performSubmit(), validateForm()

### Community 161 - "fileType.ts"
Cohesion: 0.36
Nodes (7): handleSubmit(), validate(), DisplayedFileType, FileTypeLabelColor, isValidFileType(), normalizeFileType(), PURPOSE_TYPE_LABELS

### Community 162 - "CreateGroupModal"
Cohesion: 0.50
Nodes (8): CreateGroupModal(), checkDuplicateClusters(), checkRunOrCancelWithoutView(), handleConfirmDuplicates(), handleConfirmRunWithoutView(), handleSubmit(), performSubmit(), validate()

### Community 163 - "FileForm"
Cohesion: 0.50
Nodes (4): FileForm(), loadFile(), FileFormModal(), FileManagementPage()

### Community 164 - "useFileManagementPage"
Cohesion: 0.36
Nodes (5): useFileManagementPage(), closeFileForm(), handleDeleteFile(), handleFileFormSuccess(), openFileForm()

### Community 165 - "Test connection"
Cohesion: 0.29
Nodes (6): DELETE methods, Install wscat, job deletion, Refactoring action items, /scenarios/run/{jobId}, Test connection

### Community 166 - "updateConfigDocument"
Cohesion: 0.33
Nodes (3): documentValue(), numberValue(), updateConfigDocument()

### Community 168 - "vite"
Cohesion: 0.40
Nodes (4): vite@^5.0.8, @vitejs/plugin-react@^4.2.1, vite, @vitejs/plugin-react

### Community 169 - "FileInfo"
Cohesion: 0.40
Nodes (5): FileFormProps, FileFormModalProps, FilesTableProps, ManagedFileSelectProps, FileInfo

## Knowledge Gaps
- **2 isolated node(s):** `RFC-1123`, `RFC-1123`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1463 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `configModel.ts`, `krknAiHandlers.ts`, `components/index.ts`, `krknAiState.ts`, `@patternfly/react-core`, `elasticsearchApi.ts`, `websocketService.ts`, `handlers.ts`, `TargetsList`, `RunWorkflowModal.tsx`, `CloudCredentialsCard.tsx`, `provider.ts`, `ResiliencyHistoryPage.tsx`, `GraphRunDetail.tsx`, `App.tsx`, `RollbackMenuAction.tsx`, `JobsList.tsx`, `CategoryResponse`, `usePagination`, `GraphRunDetail.test.tsx`, `react`, `Studio/WorkflowDetailsPanel.test.tsx`, `ScenariosRequest`, `App.tsx`, `useScenarioRunDetail.test.tsx`, `ElasticsearchAlertsTab.tsx`, `@patternfly/react-core`, `ResiliencyHistoryPage.test.tsx`, `ScenarioDetail.tsx`, `fileType.ts`, `package.json`, `websocketHandlers.ts`, `WorkspacesCard.tsx`, `registriesApi.ts`, `detectCircularDependencies`, `authService.ts`, `cloudProviderUtils.ts`, `components/JobsList.test.tsx`, `graphRunsApi.ts`, `devDependencies`, `componentsApi.ts`, `GraphRunDetail.test.tsx`, `Studio/index.ts`, `VisualizeInstallCard.tsx`, `KrknAIApiClient`, `workflowsApi.test.ts`, `ScenarioConfigStep.fileMounts.test.tsx`, `ScenarioRunDetailModal.tsx`, `BaseApiClient`, `FilesTable.tsx`, `KrknAIPage.test.tsx`, `useScenarioRunsPoller.ts`, `useKrknAIOrigins.ts`, `krknAiArchive.ts`, `index.tsx`, `resiliency.ts`, `ScenarioHealthCharts.tsx`, `with`, `@patternfly/react-core`, `TargetResponse`, `backupRestoreApi.ts`, `useWebSocket.test.tsx`, `IdentityManagement.tsx`, `ScenarioDetail.tsx`, `RunList.tsx`, `UserManagement.test.tsx`, `config.ts`, `operatorApi.ts`, `ScenarioRunDetailModal.tsx`, `RegistriesCard`, `RunCategoryActions`, `@testing-library/jest-dom`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **What connects `RFC-1123`, `RFC-1123` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `operatorApi.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05217391304347826 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `configModel.ts`, `krknAiHandlers.ts`, `components/index.ts`, `@patternfly/react-core`, `vitest`, `elasticsearchApi.ts`, `websocketService.ts`, `RunWorkflowModal.tsx`, `CloudCredentialsCard.tsx`, `HealthChecksEditor.tsx`, `provider.ts`, `GraphRunDetail.tsx`, `ManagedFileSelect.tsx`, `App.tsx`, `VisualizeInstallCard`, `JobsList.tsx`, `ResiliencyHistoryConfigurationTooltip.tsx`, `CategoryResponse`, `ResiliencyHistoryPage.tsx`, `RollbackMenuAction.tsx`, `usePagination`, `ElasticsearchAlertsTab.tsx`, `ScenariosRequest`, `App.tsx`, `ScenarioDetail.tsx`, `TargetForm.tsx`, `@patternfly/react-core`, `ResiliencyHistoryPage.test.tsx`, `package.json`, `RunDetail.tsx`, `WorkspacesCard.tsx`, `containers`, `registriesApi.ts`, `detectCircularDependencies`, `authService.ts`, `ScenarioExplorer.tsx`, `cloudProviderUtils.ts`, `componentsApi.ts`, `GraphRunDetail.test.tsx`, `Studio/index.ts`, `VisualizeInstallCard.tsx`, `KrknAIApiClient`, `dependencies`, `ScenarioConfigStep.fileMounts.test.tsx`, `ScenarioRunDetailModal.tsx`, `BaseApiClient`, `FilesTable.tsx`, `useScenarioRunsPoller.ts`, `ResiliencyHistoryChart.tsx`, `useKrknAIOrigins.ts`, `index.tsx`, `resiliency.ts`, `ScenarioHealthCharts.tsx`, `with`, `@patternfly/react-core`, `TargetResponse`, `backupRestoreApi.ts`, `CreateRun.tsx`, `IdentityManagement.tsx`, `RunList.tsx`, `config.ts`, `operatorApi.ts`, `ScenarioRunDetailModal.tsx`, `RunCategoryActions`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `krknAiState.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11025641025641025 - nodes in this community are weakly interconnected._
- **Why does `@patternfly/react-core` connect `@patternfly/react-core` to `configModel.ts`, `components/index.ts`, `@patternfly/react-core`, `vitest`, `elasticsearchApi.ts`, `websocketService.ts`, `RunWorkflowModal.tsx`, `CloudCredentialsCard.tsx`, `HealthChecksEditor.tsx`, `provider.ts`, `GraphRunDetail.tsx`, `App.tsx`, `VisualizeInstallCard`, `ManagedFileSelect.tsx`, `JobsList.tsx`, `ClusterComponentsEditor.tsx`, `CategoryResponse`, `ResiliencyHistoryPage.tsx`, `RollbackMenuAction.tsx`, `react`, `ElasticsearchAlertsTab.tsx`, `App.tsx`, `ScenarioDetail.tsx`, `TargetForm.tsx`, `@patternfly/react-core`, `ResiliencyHistoryPage.test.tsx`, `FileForm`, `package.json`, `RunDetail.tsx`, `LoadingScreen`, `WorkspacesCard.tsx`, `containers`, `registriesApi.ts`, `authService.ts`, `ScenarioExplorer.tsx`, `cloudProviderUtils.ts`, `componentsApi.ts`, `Studio/index.ts`, `VisualizeInstallCard.tsx`, `KrknAIApiClient`, `dependencies`, `ScenarioRunDetailModal.tsx`, `BaseApiClient`, `FilesTable.tsx`, `ResiliencyHistoryChart.tsx`, `resiliency.ts`, `ScenarioHealthCharts.tsx`, `with`, `TargetResponse`, `backupRestoreApi.ts`, `CreateRun.tsx`, `IdentityManagement.tsx`, `RunList.tsx`, `operatorApi.ts`, `RunCategoryActions`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Should `@patternfly/react-core` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._