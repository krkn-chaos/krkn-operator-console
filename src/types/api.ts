// API Request/Response Types

import type { ProviderInfo, ProviderSchema } from './provider';
import type { UserRole } from './auth';

export interface CreateTargetResponse {
  uuid: string;
}

// Terminal API Types

export interface TerminalRequest {
  cluster_id: string;  // Cluster name from KrknTargetRequest
  operator_name: string; // Provider name from KrknTargetRequest.targetData
  uuid: string;        // KrknTargetRequest UUID
  command: string;     // Full command (e.g., 'kubectl get pods -n default')
}

export interface TerminalResponse {
  stdout_base64: string;
  stderr_base64: string;
  exit_code: number;
  error?: string;      // Error type if failed
  message?: string;    // Error message if failed
}

export interface TerminalSubcommand {
  name: string;
  description: string;
}

export interface TerminalCommand {
  name: string;
  description: string;
  subcommands: TerminalSubcommand[];
}

export interface AvailableCommandsResponse {
  commands: TerminalCommand[];
}

export type ClusterHealthStatus = 'healthy' | 'unhealthy' | 'unknown';

export interface Cluster {
  'cluster-name': string;
  'cluster-api-url': string;
  /** ACM sanity-check status, independent of API liveness. */
  'cluster-status'?: ClusterHealthStatus;
  /** Whether the operator's latest liveness check found the cluster reachable. */
  online?: boolean;
  /** Timestamp of the operator's latest liveness check. */
  'checked-at'?: string;
}

export interface ClustersResponse {
  targetData: {
    [operatorName: string]: Cluster[];
  };
  status: string;
}

export interface NodesResponse {
  nodes: string[];
}

export type ClusterResourceName = 'namespaces' | 'nodes' | 'pods' | 'services' | 'pvcs' | 'vmi' | 'serviceaccounts';

export interface ClusterResourcesRequest {
  uuid: string;
  clusterName: string;
  operatorName: string;
  resource: ClusterResourceName;
  namespace?: string;
  allNamespaces?: boolean;
}

export interface ClusterResourcesResponse {
  items: Array<{
    metadata: { name: string; namespace?: string; labels?: Record<string, string> };
    spec?: { containers?: Array<{ name: string }>; selector?: Record<string, string> };
  }>;
}

// Target CRUD API Types

export type SecretType = 'kubeconfig' | 'token' | 'credentials';

export interface CreateTargetRequest {
  clusterName: string;
  secretType: SecretType;
  clusterAPIURL?: string;
  caBundle?: string;
  kubeconfig?: string;
  token?: string;
  username?: string;
  password?: string;
}

export interface UpdateTargetRequest extends CreateTargetRequest { }

export interface TargetResponse {
  uuid: string;
  clusterName: string;
  clusterAPIURL: string;
  secretType: string;
  ready: boolean;
  createdAt?: string;
  operatorSource?: string; // Source operator (krkn-operator, krkn-operator-acm, etc.) - only for discovered clusters
  clusterStatus?: ClusterHealthStatus;
  online?: boolean;
  checkedAt?: string;
}

export interface ListTargetsResponse {
  targets: TargetResponse[];
}

export interface TargetOperationResponse {
  uuid: string;
  message?: string;
}

export interface ErrorResponse {
  error: string;
  message: string;
}

export interface ScenariosRequest {
  /** Name of a private registry configured in the system. If not provided, defaults to public quay.io */
  registryName?: string;
}

export interface SignatureVerificationSettingsResponse {
  enabled: boolean;
}

export interface SignatureVerificationSettingsRequest {
  enabled: boolean;
}

/** Registry-independent scenario reference sent to the operator. */
export interface ScenarioReference {
  name: string;
  private: boolean;
  registryName?: string;
  signature_status?: SignatureStatus;
}

export interface RerunIntent {
  workspace?: WorkspaceSelection;
  rollbackEnabled?: boolean;
  /** Maximum retries after the initial attempt, restored from the replayed run. */
  maxRetries?: number;
  scenario: ScenarioReference;
  clusters: { operatorName: string; clusterName: string }[];
  environment: { [key: string]: string };
  kubeconfigPath: string;
  /** Saved cloud credential restored for the replayed scenario run. */
  cloudCredentialRef?: string;
  /** Visible category assignments restored from the run configuration. */
  categories?: string[];
  resiliencyScoreEnabled?: boolean;
  resiliencyScoreBaseline?: number;
  /** Managed files the original run mounted, restored as field selections. */
  fileReferences?: FileReference[];
}

export interface JobConfigResponse {
  /** The response hides sensitive values and targets outside the caller's view. */
  partialView?: boolean;
  workspace?: WorkspaceSelection;
  rollbackEnabled?: boolean;
  targetRequestId: string;
  targetClusters: { [operatorName: string]: string[] };
  scenario?: ScenarioReference;
  /** Backend response compatibility only; never sent by the console. */
  scenarioImage?: string;
  /** Backend response compatibility only. */
  scenarioName?: string;
  kubeconfigPath: string;
  environment: { [key: string]: string };
  /** Saved cloud credential used by the original scenario run. */
  cloudCredentialRef?: string;
  /** Categories visible to the current user and restored for replay. */
  categories?: string[];
  /** Whether scoring was enabled on the saved run. */
  resiliencyScoreEnabled?: boolean;
  /** Baseline configured on the saved run, including zero. */
  resiliencyScoreBaseline?: number;
  /** Managed files the original run mounted (present when the run used any). */
  fileReferences?: FileReference[];
  /** Maximum retries the original run was configured with (replay payloads). */
  maxRetries?: number;
}

export type SignatureStatus = 'signed' | 'unsigned' | 'untrusted' | 'unknown';

export interface ScenarioTag {
  name: string;
  signature_status?: SignatureStatus;
  digest?: string;
  size?: number;
  lastModified?: string;
}

export interface ScenariosResponse {
  scenarios: ScenarioTag[];
}

// Scenario Detail Types

export type FieldType = 'string' | 'enum' | 'number' | 'file' | 'file_base64' | 'boolean' | 'group';

export interface ClusterObjectMetadata {
  source: string;
  kind_variable?: string;
  namespace_variable?: string;
  parent_variable?: string;
  format?: 'single' | 'comma' | 'list' | 'bracket_list' | 'brace_map';
}

export interface BaseField {
  name: string;
  short_description: string;
  title?: string;
  description: string;
  variable: string;
  default?: string;
  required?: boolean;
  mount_path?: string;
  type: FieldType;
  secret?: boolean;
  group?: string;
  trigger_type?: string;
  mutually_excludes?: string;
  cluster_object?: ClusterObjectMetadata;
}

export interface StringField extends BaseField {
  type: 'string';
  validator?: string;
  validation_message?: string;
}

export interface EnumField extends BaseField {
  type: 'enum';
  separator: string;
  allowed_values: string;
}

export interface NumberField extends BaseField {
  type: 'number';
}

export interface FileField extends BaseField {
  type: 'file';
}

export interface FileBase64Field extends BaseField {
  type: 'file_base64';
}

export interface BooleanField extends BaseField {
  type: 'boolean';
}

export interface GroupField extends BaseField {
  type: 'group';
}

export type ScenarioField = StringField | EnumField | NumberField | FileField | FileBase64Field | BooleanField | GroupField;

export interface ScenarioDetail {
  name: string;
  digest?: string;
  size?: number;
  last_modified?: string;
  title: string;
  description: string;
  fields: ScenarioField[];
}

export interface ScenarioGlobals {
  name: string;
  digest?: string;
  size?: number;
  last_modified?: string;
  title: string;
  description: string;
  fields: ScenarioField[];
}

export interface ScenarioFormValues {
  [variable: string]: string | number | boolean | File;
}

export interface TouchedFields {
  [variable: string]: boolean;
}

export interface ErrorResponse {
  error: string;
  message: string;
}

/** Published PVC wrapper shown in the platform workspace catalog. */
export interface WorkspaceInfo {
  name: string;
  claimName?: string;
  groups?: [] | [string];
  availableToAll: boolean;
  available: boolean;
  reason?: string;
}

/** Bound Filesystem RWX claim in the operator namespace, visible to admins only. */
export interface WorkspacePVC {
  name: string;
}

/** Admin payload for publishing an existing PVC. */
export interface WorkspacePublishRequest {
  claimName: string;
  groups?: [] | [string];
  availableToAll?: boolean;
}

/** Published workspace selection; optional UIDs reject a replaced binding on replay. */
export interface WorkspaceSelection {
  name: string;
  workspaceUid?: string;
  claimUid?: string;
  /** Accepted only for compatibility with older replay payloads. */
  claimName?: string;
}

// Scenario Run Types

export interface ScenarioFileMount {
  name: string;
  content: string; // base64 encoded
  mountPath?: string;
}

/**
 * FileReference - Reference to a centrally-managed file by UUID
 * Used in ScenarioRunRequest to mount existing files without uploading content
 */
export interface FileReference {
  /** File UUID from centrally-managed files */
  fileId: string;
  /** Absolute path where file should be mounted in pods */
  mountPath: string;
}

export interface ScenarioRunRequest {
  workspace?: WorkspaceSelection;
  rollbackEnabled?: boolean;
  targetRequestId: string; // Target request UUID
  targetClusters: { [providerName: string]: string[] }; // Map of provider names to cluster names
  scenario: ScenarioReference;
  kubeconfigPath?: string;
  environment?: { [key: string]: string };
  files?: ScenarioFileMount[];
  /** References to centrally-managed files (optional) */
  fileReferences?: FileReference[];
  /** Optional custom label for the run, displayed in the runs list */
  customRunName?: string;
  /** Name of a saved Elasticsearch config — backend injects its credentials server-side so the password is never sent by the client */
  elasticsearchConfigName?: string;
  /** Name of a saved cloud credential — backend injects via SecretKeyRef at controller level */
  cloudCredentialRef?: string;
  /** Maximum retries after the initial attempt for the scenario run */
  maxRetries?: number;
  /** Enable resiliency score calculation for this run */
  resiliencyScoreEnabled?: boolean;
  /** Baseline used to compare calculated resiliency scores */
  resiliencyScoreBaseline?: number;
  /** Visible category names to assign to the newly created run. */
  categories?: string[];
}

/** GET /api/v1/health; older operator APIs omit the capability flag. */
export interface HealthResponse {
  status: string;
  scenarioRunBaselineSupported?: boolean;
}

export interface TargetJobResult {
  clusterName: string;
  jobId: string;
  status: string;
  podName: string;
  success: boolean;
  error?: string;
}

export interface ScenarioRunResponse {
  jobs: TargetJobResult[];
  totalTargets: number;
  successfulJobs: number;
  failedJobs: number;
}

/** @deprecated Use ClusterJobPhase instead */
export type JobStatus = 'Pending' | 'Running' | 'Succeeded' | 'Failed' | 'Stopped';

/** @deprecated Use ScenarioRunStatusResponse and ClusterJob instead */
export interface JobStatusResponse {
  jobId: string;
  clusterName: string;
  scenarioName: string;
  status: JobStatus;
  podName: string;
  startTime?: string;
  completionTime?: string;
  message: string;
}

/** @deprecated Use listScenarioRuns() response (ScenarioRunListResponse) instead */
export interface JobsListResponse {
  jobs: JobStatusResponse[];
}

// NEW API Types for ScenarioRun (CRD-based)

export type ScenarioRunPhase = 'Pending' | 'Running' | 'Cancelling' | 'Succeeded' | 'PartiallyFailed' | 'Failed' | 'Cancelled' | 'MaxRetriesExceeded';
export type ClusterJobPhase = 'Creating' | 'Pending' | 'Running' | 'Retrying' | 'Cancelling' | 'Succeeded' | 'Failed' | 'Cancelled' | 'MaxRetriesExceeded';

export interface ClusterJob {
  providerName: string; // Provider that owns this cluster (e.g., 'krkn-operator', 'krkn-operator-acm')
  clusterName: string;
  jobId: string; // UUID - still exists but secondary
  attemptHistory?: { jobId: string; scenarioImage?: string }[];
  podName: string;
  phase: ClusterJobPhase;
  startTime?: string;
  completionTime?: string;
  message?: string; // Only on errors
  containerImage?: string; // Full container image path (e.g., 'quay.io/user/repo:tag')
}

// Response from POST /api/v1/scenarios/run
export interface CreateScenarioRunResponse {
  scenarioRunName: string;
  targetClusters: { [providerName: string]: string[] };
  totalTargets: number;
  customRunName?: string;
}

// Response from GET /api/v1/scenarios/run/{scenarioRunName}
export interface ReportStatus {
  generated: boolean;
  htmlAvailable: boolean;
  pdfAvailable: boolean;
  supported?: boolean;
  generatedAt?: string;
  location?: string;
  fileSize?: number;
  message?: string;
}

export interface ScenarioRunStatusResponse {
  scenarioRunName: string;
  rollbackEnabled?: boolean;
  isRollback?: boolean; // Derived by the operator from spec.rollbackSource
  scenarioName?: string; // Optional - backend may include it in the future
  phase: ScenarioRunPhase;
  totalTargets: number;
  successfulJobs: number;
  failedJobs: number;
  cancelledJobs?: number;
  runningJobs: number;
  clusterJobs: ClusterJob[];
  creationTimestamp?: string;
  ownerUserId?: string; // Email of the user who created the run
  registryName?: string; // Name of private registry used (null for public Quay registry)
  graphRunName?: string; // Name of the parent GraphRun (if this ScenarioRun is part of a graph)
  graphNodeId?: string; // Node ID within the graph (if this ScenarioRun is part of a graph)
  customRunName?: string;
  resiliencyScoreEnabled?: boolean;
  resiliencyScoreBaseline?: number;
  resiliencyScores?: ClusterResiliencyScore[];
  reportStatus?: ReportStatus;
}

export const ROLLBACK_STATES = ['checking', 'available', 'absent', 'unavailable', 'running', 'succeeded', 'failed', 'error'] as const;
export type RollbackState = (typeof ROLLBACK_STATES)[number];

export interface RollbackAvailability {
  jobId: string;
  state: RollbackState;
  canExecute: boolean;
  rollbackRunName?: string;
  message?: string;
}

// Internal state for tracking scenario runs
export interface ScenarioRunState {
  scenarioRunName: string;
  rollbackEnabled?: boolean;
  isRollback?: boolean;
  scenarioName: string; // For display purposes
  phase: ScenarioRunPhase;
  totalTargets: number;
  successfulJobs: number;
  failedJobs: number;
  cancelledJobs?: number;
  runningJobs: number;
  clusterJobs: ClusterJob[];
  createdAt: string;
  ownerUserId?: string; // Email of the user who created the run
  registryName?: string; // Name of private registry used (null for public Quay registry)
  graphRunName?: string; // Name of the parent GraphRun (if this ScenarioRun is part of a graph)
  graphNodeId?: string; // Node ID within the graph (if this ScenarioRun is part of a graph)
  customRunName?: string; // User-provided label for the run
  resiliencyScoreEnabled?: boolean;
  resiliencyScoreBaseline?: number;
  resiliencyScores?: ClusterResiliencyScore[];
}

// User Management Types

export interface UserDetails {
  userId: string; // Email
  name: string;
  surname: string;
  role: UserRole; // From auth.ts
  organization?: string;
  active: boolean; // Account active status
  created?: string; // ISO 8601
  lastLogin?: string; // ISO 8601
  authProvider?: string;
  externalUsername?: string;
  externalEmail?: string;
}

export interface CreateUserRequest {
  userId: string;
  password: string;
  name: string;
  surname: string;
  role: UserRole;
  organization?: string;
}

export interface UpdateUserRequest {
  name?: string;
  surname?: string;
  organization?: string;
  active?: boolean;
  role?: UserRole;
}

export interface ChangePasswordRequest {
  currentPassword?: string; // Required for self-change, not required for admin changing other user's password
  newPassword: string;
}

export interface ListUsersResponse {
  users: UserDetails[];
}

export interface UserOperationResponse {
  userId: string;
  message?: string;
}

// App State Types

export type AppPhase =
  | 'initializing'
  | 'polling'
  | 'jobs_list' // Landing page
  | 'settings' // Settings page
  | 'studio' // Chaos Scenario Studio page
  | 'terminal' // Full-screen cluster terminal page
  | 'files' // File management page
  | 'categories' // Category management page
  | 'elasticsearch_data' // Elasticsearch telemetry data table page
  | 'krkn_ai' // Mock Krkn AI console
  | 'resiliency_history' // Resiliency history analytics page
  | 'visualize' // Embedded Grafana dashboards (krkn-visualize) page
  | 'selecting_clusters' // Multi-cluster selection
  | 'configuring_registry'
  | 'loading_scenarios'
  | 'selecting_scenarios'
  | 'loading_scenario_detail'
  | 'configuring_scenario'
  | 'error';

export type ErrorType = 'network' | 'timeout' | 'api_error' | 'not_found';

export interface AppError {
  message: string;
  type: ErrorType;
}

export type NotificationVariant = 'success' | 'danger' | 'warning' | 'info';

export interface Notification {
  id: string;
  variant: NotificationVariant;
  title: string;
  message?: string;
}

export interface SelectedCluster {
  operatorName: string;
  clusterName: string;
  clusterApiUrl: string;
}

export interface AppState {
  phase: AppPhase;

  // Initialization (shared)
  uuid: string | null; // Used as targetRequestId throughout workflow
  pollAttempts: number;

  // Scenario runs list (NEW: ScenarioRun-centric)
  scenarioRuns: ScenarioRunState[];
  scenarioRunsRefreshTrigger: number; // Increment to force immediate refresh
  pollingRunNames: Set<string>;
  expandedRunIds: Set<string>;
  expandedClusterJobs: Set<string>; // jobId
  loadingRunDetails: Set<string>;

  // Graph runs list (GraphRun orchestration)
  graphRuns: GraphRunState[];
  expandedGraphRunIds: Set<string>; // Graph run names that are expanded to show DAG
  studioReplayWorkflow?: StudioWorkflow | null;
  /** Categories restored when opening a graph run replay in Chaos Studio. */
  studioReplayCategories?: string[] | null;
  isWorkflowReplayLoading?: boolean;

  // Workflow state (create job flow)
  clusters: ClustersResponse['targetData'] | null;
  selectedClusters: SelectedCluster[]; // Array of selected clusters

  // Registry & scenario configuration
  registryType: 'public' | 'private' | null;
  registryConfig: ScenariosRequest | null;
  scenarios: ScenarioTag[] | null;
  selectedScenarios: string[] | null;
  selectedScenario: string | null;
  scenarioDetail: ScenarioDetail | null;
  scenarioFormValues: ScenarioFormValues | null;
  scenarioGlobals: ScenarioGlobals | null;
  globalFormValues: ScenarioFormValues | null;
  globalTouchedFields: TouchedFields | null;

  // Re-run workflow
  isRerunFlow: boolean;
  rerunIntent: RerunIntent | null;
  /** Categories restored from a run config for a scenario replay. */
  rerunCategories: string[];
  startInPreview: boolean;
  rerunScenario: ScenarioReference | null;
  rerunKubeconfigPath: string | null;
  rerunCloudCredentialRef: string | null;
  rerunWorkspace: WorkspaceSelection | null;
  rerunRollbackEnabled: boolean;
  rerunResiliencyScoreEnabled?: boolean;
  rerunResiliencyScoreBaseline?: number;
  /** Maximum retries restored from the replayed run's configuration. */
  rerunMaxRetries: number | undefined;

  // Error handling
  error: AppError | null;

  // Provider configuration
  providers: ProviderInfo[] | null;
  providerConfigUuid: string | null;
  providerConfigStatus: 'idle' | 'creating' | 'polling' | 'ready' | 'error';
  providerConfigData: { [providerName: string]: ProviderSchema } | null;

  // Global notifications
  notifications: Notification[];
}

// Action Types

export type AppAction =
  // Initialization
  | { type: 'INIT_START' }
  | { type: 'INIT_SUCCESS'; payload: { uuid: string } }
  | { type: 'INIT_ERROR'; payload: AppError }
  | { type: 'POLL_ATTEMPT'; payload: { attempt: number } }
  | { type: 'POLL_SUCCESS' }
  | { type: 'POLL_ERROR'; payload: AppError }

  // Scenario runs list management (NEW: ScenarioRun-centric)
  | { type: 'JOBS_LIST_READY' }
  | { type: 'SCENARIO_RUN_CREATED'; payload: { scenarioRunName: string; targetClusters: { [providerName: string]: string[] }; totalTargets: number; scenarioName: string } }
  | { type: 'ADD_SCENARIO_RUN'; payload: { run: ScenarioRunState } }
  | { type: 'UPDATE_SCENARIO_RUN'; payload: { run: ScenarioRunState } }
  | { type: 'LOAD_SCENARIO_RUNS_SUCCESS'; payload: { runs: ScenarioRunState[] } }
  | { type: 'TOGGLE_RUN_ACCORDION'; payload: { scenarioRunName: string } }
  | { type: 'TOGGLE_CLUSTER_JOB_ACCORDION'; payload: { jobId: string } }
  | { type: 'SET_RUN_DETAILS_LOADING'; payload: { scenarioRunName: string; loading: boolean } }

  // Graph runs list management
  | { type: 'GRAPH_RUN_CREATED'; payload: { graphRunName: string; totalNodes: number } }
  | { type: 'ADD_GRAPH_RUN'; payload: { run: GraphRunState } }
  | { type: 'UPDATE_GRAPH_RUN'; payload: { run: GraphRunState } }
  | { type: 'LOAD_GRAPH_RUNS_SUCCESS'; payload: { runs: GraphRunState[] } }
  | { type: 'TOGGLE_GRAPH_RUN_ACCORDION'; payload: { graphRunName: string } }
  | { type: 'DELETE_GRAPH_RUN'; payload: { graphRunName: string } }
  | { type: 'START_WORKFLOW_REPLAY' }
  | { type: 'WORKFLOW_REPLAY_FAILED' }
  | { type: 'OPEN_STUDIO_REPLAY'; payload: { workflow: StudioWorkflow; categories?: string[] } }

  // Workflow control (NEW)
  | { type: 'START_CREATE_WORKFLOW' }
  | { type: 'CANCEL_WORKFLOW' }

  // Cluster selection
  | { type: 'CLUSTERS_SUCCESS'; payload: { clusters: ClustersResponse['targetData'] } }
  | { type: 'CLUSTERS_ERROR'; payload: AppError }
  | { type: 'TOGGLE_CLUSTER'; payload: { cluster: SelectedCluster } } // Multi-select
  | { type: 'CLUSTERS_SELECTED' } // Proceed with selected clusters

  // Registry configuration
  | { type: 'CONFIGURE_REGISTRY' }
  | { type: 'REGISTRY_CONFIGURED'; payload: { registryType: 'public' | 'private'; registryConfig: ScenariosRequest } }

  // Scenario selection
  | { type: 'SCENARIOS_LOADING' }
  | { type: 'SCENARIOS_SUCCESS'; payload: { scenarios: ScenarioTag[] } }
  | { type: 'SCENARIOS_ERROR'; payload: AppError }
  | { type: 'SELECT_SCENARIOS'; payload: { scenarios: string[] } }
  | { type: 'SELECT_SCENARIO_FOR_DETAIL'; payload: { scenarioName: string } }
  | { type: 'RERUN_SCENARIO'; payload: RerunIntent }

  // Scenario configuration
  | { type: 'SCENARIO_DETAIL_LOADING' }
  | { type: 'SCENARIO_DETAIL_SUCCESS'; payload: { scenarioDetail: ScenarioDetail } }
  | { type: 'SCENARIO_DETAIL_ERROR'; payload: AppError }
  | { type: 'UPDATE_SCENARIO_FORM'; payload: { formValues: ScenarioFormValues } }
  | { type: 'SCENARIO_GLOBALS_SUCCESS'; payload: { scenarioGlobals: ScenarioGlobals } }
  | { type: 'SCENARIO_GLOBALS_ERROR'; payload: AppError }
  | { type: 'UPDATE_GLOBAL_FORM'; payload: { formValues: ScenarioFormValues; touchedFields: TouchedFields } }

  // Batch scenario execution
  | { type: 'SCENARIOS_RUN_BATCH_SUCCESS' } // No payload - scenarioRun already added via ADD_SCENARIO_RUN
  | { type: 'SCENARIOS_RUN_BATCH_ERROR'; payload: AppError }

  // Navigation
  | { type: 'GO_BACK' }
  | { type: 'RETRY' }
  | { type: 'NAVIGATE_TO_SETTINGS' }
  | { type: 'NAVIGATE_TO_STUDIO' }
  | { type: 'NAVIGATE_TO_TERMINAL' }
  | { type: 'NAVIGATE_TO_FILES' }
  | { type: 'NAVIGATE_TO_CATEGORIES' }
  | { type: 'NAVIGATE_TO_ELASTICSEARCH_DATA' }
  | { type: 'NAVIGATE_TO_KRKN_AI' }
  | { type: 'NAVIGATE_TO_RESILIENCY_HISTORY' }
  | { type: 'NAVIGATE_TO_VISUALIZE' }

  // Notifications
  | { type: 'SHOW_NOTIFICATION'; payload: { notification: Notification } }
  | { type: 'HIDE_NOTIFICATION'; payload: { id: string } }

  // Provider configuration
  | { type: 'PROVIDERS_LOADED'; payload: { providers: ProviderInfo[] } }
  | { type: 'PROVIDER_STATUS_UPDATED'; payload: { name: string; active: boolean } }
  | { type: 'PROVIDER_CONFIG_CREATE_START' }
  | { type: 'PROVIDER_CONFIG_CREATE_SUCCESS'; payload: { uuid: string } }
  | { type: 'PROVIDER_CONFIG_READY'; payload: { data: { [providerName: string]: ProviderSchema } } }
  | { type: 'PROVIDER_CONFIG_ERROR'; payload: { error: string } }
  | { type: 'PROVIDER_CONFIG_SUBMIT_SUCCESS'; payload: { providerName: string } }
  | { type: 'PROVIDER_CONFIG_RESET' };

// Active Runs Dashboard API Types
export interface ActiveRunsResponse {
  totalActiveRuns: number;
  totalClusters: number;
  clusterRuns: {
    [clusterName: string]: string[]; // cluster name -> array of run names
  };
}

// Group Management Types

export interface ClusterPermissions {
  [clusterAPIURL: string]: {
    actions: Array<'view' | 'run' | 'cancel'>;
  };
}

export interface GroupDetails {
  name: string;
  /** Canonical Kubernetes-safe group identifier used in access assignments. */
  id?: string;
  description?: string;
  clusterPermissions: ClusterPermissions;
  memberCount?: number;
  createdAt?: string;
  externalGroups?: ExternalGroupMapping[];
}

/** The provider instance ID scopes each external group, avoiding name collisions. */
export interface ExternalGroupMapping {
  provider: string;
  group: string;
  groupId?: string;
}

export interface CreateGroupRequest {
  name: string;
  description?: string;
  clusterPermissions: ClusterPermissions;
  discoveryUuid?: string; // UUID of cluster discovery request for cleanup
  externalGroups?: ExternalGroupMapping[];
}

export interface UpdateGroupRequest {
  description?: string;
  clusterPermissions?: ClusterPermissions;
  discoveryUuid?: string; // UUID of cluster discovery request for cleanup
  externalGroups?: ExternalGroupMapping[];
}

export interface ListGroupsResponse {
  groups: GroupDetails[];
}

export interface GroupOperationResponse {
  name: string;
  message?: string;
}

export interface GroupMemberDetails {
  userId: string; // Email
  name: string;
  surname: string;
  role: UserRole;
}

export interface ListGroupMembersResponse {
  members: GroupMemberDetails[];
}

export interface AddGroupMemberRequest {
  userId: string; // Email
}

export interface GroupMemberOperationResponse {
  groupName: string;
  userId: string;
  message?: string;
}

// MCP Client Types (admin-managed service accounts for MCP access)

export interface MCPClientDetails {
  name: string;
  description: string;
  disabled: boolean;
  groups: string[];
  /** Empty string ("") when the MCP client has no token */
  tokenId: string;
  tokenIssuedAt?: string;
  tokenExpiresAt?: string;
  lastUsedAt?: string;
  createdAt: string;
}

export interface ListMCPClientsResponse {
  mcpClients: MCPClientDetails[];
  total: number;
  mcpEnabled: boolean;
}

export interface CreateMCPClientRequest {
  name: string;
  description?: string;
  groups?: string[];
}

export interface UpdateMCPClientRequest {
  description?: string;
  disabled?: boolean;
  /** REPLACES all group labels; [] clears group membership */
  groups?: string[];
}

export interface IssueMCPClientTokenResponse {
  /** Shown ONCE — never persisted or logged */
  token: string;
  tokenId: string;
  expiresAt: string;
  message: string;
}

// Registry Management Types

export type AuthType = 'token' | 'password';

export type WorkloadImageRole = 'hog' | 'tools' | 'synFlood' | 'networkChaos';

export const WORKLOAD_IMAGE_ROLES: WorkloadImageRole[] = ['hog', 'tools', 'synFlood', 'networkChaos'];

export const DEFAULT_WORKLOAD_IMAGE_TAGS: Record<WorkloadImageRole, string> = {
  hog: 'workload-krkn-hog',
  tools: 'workload-krkn-tools',
  synFlood: 'workload-krkn-syn-flood',
  networkChaos: 'workload-krkn-network-chaos',
};

export interface RegistryImageTags {
  aiOrchestratorTag?: string;
  aiResultUploaderTag?: string;
  workloadImageTags?: Partial<Record<WorkloadImageRole, string>>;
}

export interface RegistryDetails extends RegistryImageTags {
  name: string;
  registryUrl: string;
  scenarioRepository: string;
  authType: AuthType;
  description?: string;
  skipTls: boolean;
  insecure: boolean;
  groups?: string[];
  availableToAll?: boolean;
  createdAt?: string;
  createdBy?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface CreateRegistryRequest extends RegistryImageTags {
  name: string;
  registryUrl: string;
  scenarioRepository: string;
  authType: AuthType;
  username?: string;
  password?: string; // Contains either token (if authType=token) or password (if authType=password)
  description?: string;
  skipTls?: boolean;
  insecure?: boolean;
  groups?: string[];
  availableToAll?: boolean;
}

export interface UpdateRegistryRequest extends RegistryImageTags {
  registryUrl?: string;
  scenarioRepository?: string;
  authType?: AuthType;
  username?: string;
  password?: string; // Contains either token (if authType=token) or password (if authType=password)
  description?: string;
  skipTls?: boolean;
  insecure?: boolean;
  groups?: string[];
  availableToAll?: boolean;
}

export interface ListRegistriesResponse {
  registries: RegistryDetails[];
}

export interface RegistryOperationResponse {
  name: string;
  message?: string;
}

export interface AvailableRegistry extends RegistryImageTags {
  name: string;
  registryUrl: string;
  scenarioRepository: string;
  description?: string;
}

export interface AvailableRegistriesResponse {
  registries: AvailableRegistry[];
}


// Graph Run API Types

/**
 * GraphScenarioNode represents a node in the scenario dependency graph
 * Compatible with krknctl ScenarioNode structure
 */
export interface GraphScenarioNode {
  workspace?: WorkspaceSelection;
  rollbackEnabled?: boolean;
  /** Explicit built-in graph node type; trigger nodes wait on event conditions. */
  nodeType?: 'scenario' | 'trigger';
  /** Optional comment describing the scenario */
  _comment?: string;
  /** Registry-independent scenario identity sent to the operator. */
  scenario?: ScenarioReference;
  /** @deprecated Legacy fields are accepted only for stored workflow compatibility. */
  image?: string;
  /** @deprecated Use scenario.name. */
  name?: string;
  /** Environment variables for the scenario */
  env?: { [key: string]: string };
  /** Volume mounts for the scenario */
  volumes?: { [key: string]: string };
  /** Node ID that this scenario depends on (parent in the graph) */
  depends_on?: string;
  /** Positive multiplier for this scenario's resiliency score contribution */
  resiliencyWeight?: number;
  /** Saved cloud credential to inject for this node (overrides graph-level default) */
  cloudCredentialRef?: string;
}

/**
 * NodeStatus represents the status of a single node in the dependency graph
 */
export interface NodeStatus {
  /** Unique identifier for this node in the graph */
  nodeId: string;
  /** Human-readable name of the scenario */
  nodeName: string;
  /** Current phase of this node */
  phase: 'Pending' | 'Running' | 'Completed' | 'Failed' | 'Blocked';
  /** Reference to the KrknScenarioRun CR created for this node */
  scenarioRunRef?: string;
  /** When this node started execution */
  startTime?: string;
  /** When this node completed execution */
  completionTime?: string;
  /** List of node IDs that this node depends on */
  dependsOn?: string[];
  /** Additional information about the node status */
  message?: string;
  /** Per-cluster resiliency scores for this node (multi-cluster support) */
  resiliencyScores?: ClusterResiliencyScore[];
  /** Average resiliency score across all clusters (convenience field from backend) */
  resiliencyScoreAvg?: number;
}

/**
 * GraphRunSummary contains aggregate statistics about the graph run
 */
export interface GraphRunSummary {
  /** Total number of nodes in the graph */
  totalNodes: number;
  /** Number of successfully completed nodes */
  completedNodes: number;
  /** Number of currently running nodes */
  runningNodes: number;
  /** Number of failed nodes */
  failedNodes: number;
  /** Number of pending nodes (including blocked nodes) */
  pendingNodes: number;
}

/**
 * GraphRunSpec represents the specification of a graph run
 */
export interface GraphRunSpec {
  /** Dependency graph of scenarios to execute (maps node ID to scenario node) */
  graph: { [nodeId: string]: GraphScenarioNode };
  /** Reference to the KrknTargetRequest CR UUID */
  targetRequestId: string;
  /** Map of provider name to list of cluster names */
  targetClusters: { [providerName: string]: string[] };
  /** Maximum retries after the initial attempt for each node */
  maxRetries?: number;
  /** Email address of the user who created this graph run */
  ownerUserId?: string;

  // Resiliency score configuration
  resiliencyScoreEnabled?: boolean;
  resiliencyMountPath?: string;
  resiliencyScoreBaseline?: number;
}

/**
 * ResiliencyScoreResponse represents the calculated resiliency score result (single-cluster)
 * @deprecated Use GraphClusterScore for multi-cluster support
 */
export interface ResiliencyScoreResponse {
  /** Final calculated score (0-100) */
  calculated: number;
  /** User-defined baseline (same as spec) */
  baseline?: number;
  /** Result status; "not-applicable" means the graph had no scorable scenario nodes */
  status: 'pass' | 'fail' | 'no-baseline' | 'not-applicable';
  /** Human-readable result message */
  message?: string;
}

/**
 * ClusterResiliencyScore represents a per-node, per-cluster resiliency score
 */
export interface ClusterResiliencyScore {
  /** Name of the cluster this score was calculated on */
  clusterName: string;
  /** Resiliency score value (0-100) */
  score: number;
  status?: 'calculated' | 'error';
  message?: string;
}

/**
 * GraphClusterScore represents the overall resiliency score for a single cluster
 */
export interface GraphClusterScore {
  /** Name of the cluster */
  clusterName: string;
  /** Score for this cluster (0-100); ignored when status is error */
  calculated: number;
  /** User-defined baseline */
  baseline?: number;
  /** Pass/fail/no-baseline status for this cluster; "error" and "not-applicable" are terminal states set by the operator */
  status: 'pass' | 'fail' | 'no-baseline' | 'calculating' | 'error' | 'not-applicable';
  /** Human-readable result message */
  message?: string;
  /** Per-node score contributions within this cluster (nodeId -> score) */
  nodeContributions?: Record<string, number>;
}

/**
 * GraphRunStatus represents the status of a graph run
 */
export interface GraphRunStatus {
  /** Overall phase of the graph run */
  phase: 'Pending' | 'Running' | 'Completed' | 'Failed' | 'PartiallyFailed';
  /** Aggregate statistics about the graph run */
  summary: GraphRunSummary;
  /** Status of each node in the graph */
  nodeStatuses: NodeStatus[];
  /** Pre-computed topological levels for frontend rendering */
  resolvedLevels: string[][];
  /** When the graph run started */
  startTime?: string;
  /** When the graph run completed */
  completionTime?: string;

  // Resiliency score results per cluster (populated when run completes)
  resiliencyScores?: GraphClusterScore[];
}

/**
 * GraphRunListItem represents a single item in the graph runs list
 * Response from GET /api/v1/graphruns
 */
export interface GraphRunListItem {
  name: string;
  namespace: string;
  creationTimestamp: string;
  phase: 'Pending' | 'Running' | 'Completed' | 'Failed' | 'PartiallyFailed';
  ownerUserId: string;
  targetRequestId: string;
  summary: GraphRunSummary;
  startTime?: string;
  completionTime?: string;

  // Resiliency score fields
  resiliencyScoreEnabled?: boolean;
  resiliencyScoreBaseline?: number;
  resiliencyScore?: ResiliencyScoreResponse;
  resiliencyScores?: GraphClusterScore[];
}

/**
 * GraphRunDetail represents detailed information about a single graph run
 * Response from GET /api/v1/graphruns/:name and POST /api/v1/graphruns
 */
export interface GraphRunDetail {
  name: string;
  namespace: string;
  creationTimestamp: string;
  spec: GraphRunSpec;
  status: GraphRunStatus;
}

/**
 * CreateGraphRunRequest is the request body for POST /api/v1/graphruns
 */
export interface CreateGraphRunRequest {
  /** Dependency graph of scenarios to execute */
  graph: { [nodeId: string]: GraphScenarioNode };
  /** Reference to the KrknTargetRequest CR UUID */
  targetRequestId: string;
  /** Map of provider name to list of cluster names */
  targetClusters: { [providerName: string]: string[] };
  /** Default cloud credential for all nodes (individual nodes may override) */
  cloudCredentialRef?: string;
  /** Maximum retries after the initial attempt for each node */
  maxRetries?: number;
  /** Visible category names to assign to the newly created graph run. */
  categories?: string[];
}

/**
 * ResiliencyScoreConfig - Configuration for resiliency score calculation
 */
export interface ResiliencyScoreConfig {
  /** Baseline score value (float, >= 0) */
  baseline: number;
  /**
   * Container path the alerts file was mounted at. New runs resolve it at
   * submit time from the scenario's ALERTS_PATH field; it is only populated
   * when replaying a run saved with a recorded path.
   */
  mountPath?: string;
  /** Single file ID for all nodes (when using 'same file' mode) */
  fileId?: string;
  /** Per-node file mapping (when using 'per-node' mode) */
  perNodeFiles?: { [nodeId: string]: string };
}

/**
 * ListGraphRunsFilters for filtering graph runs in GET /api/v1/graphruns
 */
export interface ListGraphRunsFilters {
  /** Filter by owner user ID (email) */
  ownerUserId?: string;
}

/**
 * GraphRunState - Internal state for tracking graph runs in the frontend (list view)
 * Lightweight version for list display - matches GraphRunListItem from backend
 * Full details (graph, nodeStatuses, resolvedLevels) fetched on-demand via getGraphRun()
 */
export interface GraphRunState {
  /** Unique name of the graph run (e.g., graphrun-abc123) */
  name: string;
  /** Kubernetes namespace */
  namespace: string;
  /** When the graph run was created */
  creationTimestamp: string;
  /** Overall phase of the graph run */
  phase: 'Pending' | 'Running' | 'Completed' | 'Failed' | 'PartiallyFailed';
  /** Email of the user who created the graph run */
  ownerUserId: string;
  /** Reference to the KrknTargetRequest CR UUID */
  targetRequestId: string;
  /** Aggregate statistics about the graph run */
  summary: GraphRunSummary;
  /** When the graph run started execution */
  startTime?: string;
  /** When the graph run completed execution */
  completionTime?: string;

  // Resiliency score fields (from GraphRunListItem)
  resiliencyScoreEnabled?: boolean;
  resiliencyScoreBaseline?: number;
  resiliencyScores?: GraphClusterScore[];
  /** Aggregated resiliency score (computed from resiliencyScores) */
  resiliencyScore?: ResiliencyScoreResponse;
}

/**
 * RunItem - Union type for items displayed in the runs list
 * Can be either a regular scenario run or a graph run
 * Both types are lightweight for list performance
 */
export type RunItem =
  | (ScenarioRunState & { runType: 'scenario' })
  | (GraphRunState & { runType: 'graph' });

// Re-export PaginationMeta from websocket types (single source of truth)
export type { PaginationMeta } from './websocket';

/** Server-side unified job item from GET /api/v2/jobs */
export interface RollbackRunSummary {
  scenarioRunName: string;
  sourceJobId: string;
  iteration?: number;
  phase: ScenarioRunPhase;
  ownerUserId?: string;
  createdAt: string;
  jobId?: string;
  podName?: string;
  jobPhase?: ClusterJobPhase;
}

export interface UnifiedJobItem {
  type: 'scenarioRun' | 'graphRun';
  name: string;
  createdAt: string;
  /** Category names visible to the current user and associated with this run. */
  categories?: string[];
  scenarioRun?: ScenarioRunStatusResponse;
  graphRun?: GraphRunListItem;
  rollbackRuns?: RollbackRunSummary[];
}

/** Aggregate job statistics computed across all runs (not just the current page). */
export interface JobStatsSummary {
  totalJobs: number;
  succeededJobs: number;
  failedJobs: number;
}

/** Response from GET /api/v1/scenarios/run (paginated) */
export interface ScenarioRunListResponse {
  scenarioRuns: ScenarioRunStatusResponse[];
  pagination?: import('./websocket').PaginationMeta;
}

/** Response from GET /api/v2/jobs */
export interface UnifiedJobsResponse {
  jobs: UnifiedJobItem[];
  pagination: import('./websocket').PaginationMeta;
  stats: JobStatsSummary;
}

// Chaos Scenario Studio Types

/**
 * StudioNodeStatus - Configuration status of a node in the studio
 */
export type StudioNodeStatus = 'unconfigured' | 'configured';

/**
 * Managed-file selections recorded on a studio node: the schema variable of
 * each selected `file` field maps to the selected fileId and the mount path
 * the operator mounts it at.
 */
export interface StudioNodeFileMounts {
  [variable: string]: { fileId: string; mountPath: string };
}

/**
 * StudioNode - Represents a scenario node in the studio canvas
 */
export interface StudioNode {
  /** Unique node identifier (user-defined, pattern: ^[a-z0-9\-]{5,25}$) */
  nodeId: string;
  /** Configuration status of the node */
  status: StudioNodeStatus;
  nodeType?: 'scenario' | 'trigger';
  /** Node configuration (only present when status === 'configured') */
  config?: {
    nodeType?: 'scenario' | 'trigger';
    /** Registry type (public or private) */
    registryType: 'public' | 'private';
    /** Registry configuration (contains registryName for private registries) */
    registryConfig: ScenariosRequest;
    /** Selected scenario name */
    scenarioName: string;
    /** Full scenario image URL */
    scenarioImage: string;
    /** Signature status observed when the scenario was selected. */
    signature_status?: SignatureStatus;
    /** Scenario form values (environment variables) */
    scenarioFormValues: ScenarioFormValues;
    /** Global form values (optional) */
    globalFormValues?: ScenarioFormValues;
    /** Global touched fields (tracks which global fields were modified) */
    globalTouchedFields?: TouchedFields;
    /** Workspace selected for this scenario node. */
    workspace?: WorkspaceSelection;
    rollbackEnabled?: boolean;
    /** Volume mounts (mock dropdown for now) */
    volumes?: { [key: string]: string };
    /** Managed-file selections, keyed by the field variable they mount for. */
    fileMounts?: StudioNodeFileMounts;
    /** File mounts (mock dropdown for now) */
    files?: string[];
    /** Positive multiplier for this scenario's resiliency score contribution */
    resiliencyWeight?: number;
    /** Saved cloud credential injected server-side for this node */
    cloudCredentialRef?: string;
  };
  /** Node position on canvas */
  position: { x: number; y: number };
}

/**
 * StudioEdge - Represents a dependency edge between two nodes
 */
export interface StudioEdge {
  /** Edge ID (format: "source-target") */
  id: string;
  /** Source node ID */
  source: string;
  /** Target node ID (target depends on source) */
  target: string;
}

/**
 * StudioWorkflow - Complete workflow state in the studio
 */
export interface StudioWorkflow {
  /** All nodes in the workflow */
  nodes: StudioNode[];
  /** All edges (dependencies) in the workflow */
  edges: StudioEdge[];
  /** Next node number for auto-positioning */
  nextNodeNumber: number;
  /** Resiliency scoring configuration restored when replaying a workflow. */
  resiliencyScoreConfig?: ResiliencyScoreConfig;
  /** Default cloud credential restored for workflow replay. */
  cloudCredentialRef?: string;
}

/**
 * StudioAutosave - Autosave data structure
 */
export interface StudioAutosave {
  /** Saved workflow state */
  workflow: StudioWorkflow;
  /** Run categories selected before the workflow was saved. */
  categories?: string[];
  /** When the autosave was created */
  timestamp: number;
  /** Autosave format version */
  version: string;
}

// ============================================================================
// File Management API Types
// ============================================================================

/**
 * FileResponse - ConfigMap-based file data (full details)
 */
export interface FileResponse {
  /** File UUID (unique identifier) */
  fileId: string;
  /** File name (ConfigMap key) */
  fileName: string;
  /** File content */
  content: string;
  /** File description */
  description?: string;
  /** Groups that can access this file */
  groups?: string[];
  /** If true, available to all users */
  availableToAll: boolean;
  /** Optional file purpose (e.g., 'workflow-template') */
  filePurpose?: string;
  /** Category names assigned to this file. */
  categories?: string[];
  /** User-defined file type (e.g. 'alerts', 'metrics'); absent when untyped. */
  fileType?: string;
}

/**
 * CreateFileRequest - Request to create a new file
 * Note: fileId and ConfigMap name are auto-generated server-side
 */
export interface CreateFileRequest {
  /** File name (ConfigMap key) */
  fileName: string;
  /** File content */
  content: string;
  /** File description (optional) */
  description?: string;
  /** Groups that can access this file (optional if availableToAll) */
  groups?: string[];
  /** If true, available to all users */
  availableToAll: boolean;
  /** Optional file purpose (e.g., 'workflow-template') */
  filePurpose?: string;
  /** Category names to associate with the file (optional) */
  categories?: string[];
  /** User-defined file type (optional), e.g. 'alerts' or 'metrics'. */
  fileType?: string;
}

/**
 * CreateFileResponse - Response from creating a file
 */
export interface CreateFileResponse {
  /** Success message */
  message: string;
  /** Auto-generated file UUID */
  fileId: string;
}

/**
 * UpdateFileRequest - Request to update an existing file
 */
export interface UpdateFileRequest {
  /** File name (ConfigMap key) */
  fileName: string;
  /** File content */
  content: string;
  /** File description (optional) */
  description?: string;
  /** Groups that can access this file (optional if availableToAll) */
  groups?: string[];
  /** If true, available to all users */
  availableToAll: boolean;
  /** Optional file purpose (e.g., 'workflow-template') */
  filePurpose?: string;
  /**
   * Replaces the file's categories. Omit the field to preserve the current
   * associations; send an empty array to clear them.
   */
  categories?: string[];
  /** Replaces the file's user-defined type; omit to preserve it. */
  fileType?: string;
}

/**
 * UpdateFileResponse - Response from updating a file
 */
export interface UpdateFileResponse {
  /** Success message */
  message: string;
  /** File UUID */
  fileId: string;
}

/**
 * FileInfo - Minimal file information for listings
 */
export interface FileInfo {
  /** File UUID */
  fileId: string;
  /** File name (ConfigMap data key) */
  fileName: string;
  /** User-defined workflow name (only for workflow-template files) */
  workflowName?: string;
  /** File description */
  description?: string;
  /** If true, available to all users */
  availableToAll: boolean;
  /** Groups that can access this file */
  groups?: string[];
  /** Optional file purpose (e.g., 'workflow-template') */
  filePurpose?: string;
  /** Category names assigned to this file. */
  categories?: string[];
  /** User-defined file type (e.g. 'alerts', 'metrics'); absent when untyped. */
  fileType?: string;
}

/**
 * AvailableFilesResponse - Response from GET /api/v1/files/available
 */
export interface AvailableFilesResponse {
  /** Array of available files (minimal info) */
  files: FileInfo[];
}

/**
 * DeleteFileResponse - Response from deleting a file
 */
export interface DeleteFileResponse {
  /** Success message */
  message: string;
}

/**
 * FilesListResponse - Response containing full file details
 * @deprecated Use AvailableFilesResponse for listings, FileResponse for individual files
 */
export interface FilesListResponse {
  /** Array of files */
  files: FileResponse[];
}

// ============================================================================
// Workflow Templates API Types
// ============================================================================

export interface WorkflowInfo {
  workflowId: string;
  workflowName: string;
  description?: string;
  nodeCount?: number;
}

export interface AvailableWorkflowsResponse {
  workflows: WorkflowInfo[];
}

export interface WorkflowResponse {
  workflowId: string;
  workflowName: string;
  graph: { [nodeId: string]: GraphScenarioNode };
  studioLayout?: StudioWorkflow;
  description?: string;
  availableToAll: boolean;
  groups?: string[];
  /** Workflow-level category metadata, when supported by the operator API. */
  categories?: string[];
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface CreateWorkflowRequest {
  workflowName: string;
  graph: { [nodeId: string]: GraphScenarioNode };
  studioLayout?: StudioWorkflow;
  description?: string;
  availableToAll: boolean;
  groups?: string[];
  categories?: string[];
}

export interface CreateWorkflowResponse {
  message: string;
  workflowId: string;
}

export interface UpdateWorkflowRequest {
  workflowName: string;
  graph: { [nodeId: string]: GraphScenarioNode };
  studioLayout?: StudioWorkflow;
  description?: string;
  availableToAll: boolean;
  groups?: string[];
  categories?: string[];
}

export interface UpdateWorkflowResponse {
  message: string;
  workflowId: string;
}

export interface DeleteWorkflowResponse {
  message: string;
}

// ============================================================================
// Groups API Types
// ============================================================================

/**
 * GroupResponse - User group information
 */
export interface GroupResponse {
  /** Canonical Kubernetes-safe group identifier (CR name / label suffix) */
  id?: string;
  /** Human-readable display name */
  name: string;
  /** Group description */
  description?: string;
}

/**
 * GroupsListResponse - Response containing list of groups
 */
export interface GroupsListResponse {
  /** Array of groups */
  groups: GroupResponse[];
}

/** Public category data returned by the operator API. */
export interface CategoryResponse {
  /** Immutable Kubernetes-safe category name. */
  name: string;
  /** Optional hex color used to display the category. */
  color?: string;
  /** The group that can view this category, when it is group-scoped. */
  groups?: string[];
  /** Whether the category is visible to all users. */
  availableToAll: boolean;
  /** User ID of the creator, used to show management actions. */
  createdBy?: string;
}

/** Response containing categories visible to the caller. */
export interface CategoriesListResponse {
  categories: CategoryResponse[];
  total: number;
}

/** Filters used to query score history across visible categories and clusters. */
export interface ResiliencyHistoryQueryRequest {
  categories: string[];
  clusters: string[];
  clusterProviders?: Record<string, string[]>;
}

/** One scored scenario run returned by the resiliency history query. */
export interface ResiliencyHistoryDataPoint {
  date: string;
  runId: string;
  runType: string;
  score: number;
  baseline?: number;
  configurationGroupId: string;
  providerName?: string;
}

/** Run metadata shared by score points in a category configuration group. */
export interface ResiliencyHistoryConfigurationGroup {
  runType: string;
  representativeRunId: string;
  scenarioNames?: string[];
  /** Deterministic readable alias for the group's environment-parameter profile. */
  parameterProfileName?: string;
}

/** Query result nested by cluster, category, then score datapoint. */
export interface ResiliencyHistoryQueryResponse {
  clusters: Record<string, Record<string, ResiliencyHistoryDataPoint[]>>;
  configurationGroups: Record<string, Record<string, ResiliencyHistoryConfigurationGroup>>;
}

/** Request to create a category. */
export interface CreateCategoryRequest {
  name: string;
  color?: string;
  groups?: string[];
  availableToAll: boolean;
}

/** Mutable category fields. Visibility fields must be sent together. */
export interface UpdateCategoryRequest {
  color?: string;
  groups?: string[];
  availableToAll?: boolean;
}

/** Response from deleting a category. */
export interface DeleteCategoryResponse {
  message: string;
}

/** Response from associating or disassociating a run with a category. */
export interface CategoryEntityAssociationResponse {
  category: string;
  entityType: 'KrknScenarioRun' | 'KrknGraphRun';
  entityName: string;
  associated: boolean;
}

// Elasticsearch Config Types

export interface ElasticsearchConfig {
  name: string;
  host: string;
  port: number;
  username?: string;
  password?: string;
  telemetryIndex?: string;
  metricsIndex?: string;
  alertsIndex?: string;
  insecureSkipTlsVerify?: boolean;
  groups?: string[];
  availableToAll?: boolean;
  createdAt?: string;
  createdBy?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface CreateElasticsearchConfigRequest {
  name: string;
  host: string;
  port?: number;
  username?: string;
  password?: string;
  telemetryIndex?: string;
  metricsIndex?: string;
  alertsIndex?: string;
  insecureSkipTlsVerify?: boolean;
  groups?: string[];
  availableToAll?: boolean;
}

export interface UpdateElasticsearchConfigRequest {
  host: string;
  port?: number;
  username?: string;
  password?: string;
  telemetryIndex?: string;
  metricsIndex?: string;
  alertsIndex?: string;
  insecureSkipTlsVerify?: boolean;
  groups?: string[];
  availableToAll?: boolean;
}

export interface ListElasticsearchConfigsResponse {
  configs: ElasticsearchConfig[];
  total: number;
}

export interface ElasticsearchConfigOperationResponse {
  message: string;
  name?: string;
}

// Elasticsearch telemetry query types

// InlineElasticsearchConnection carries an ephemeral connection supplied
// directly on a query instead of referencing a saved config. It lets any user
// (including non-admins, who cannot create stored configs) connect to an ES
// cluster and fetch telemetry without persisting credentials. The values are
// used only for the request and are never saved.
export interface InlineElasticsearchConnection {
  host: string;
  port?: number;
  username?: string;
  password?: string;
  telemetryIndex: string;
}

export type ElasticsearchSortOrder = 'asc' | 'desc';
export type TelemetrySortField = 'scenario_type' | 'start_timestamp' | 'end_timestamp' | 'status';
export type AlertSortField = 'uuid' | 'phase' | 'created_at' | 'severity';

export interface TelemetrySortOptions {
  sortBy: TelemetrySortField;
  sortOrder: ElasticsearchSortOrder;
}

export interface AlertSortOptions {
  sortBy: AlertSortField;
  sortOrder: ElasticsearchSortOrder;
}

export interface AlertFieldFilter {
  key: string;
  value: string;
}

export interface QueryTelemetryRequest {
  // Exactly one of configName or inline must be supplied.
  configName?: string;
  inline?: InlineElasticsearchConnection;
  // size is the page size; page is the 1-based page number. The backend computes
  // the Elasticsearch offset as (page-1)*size.
  size?: number;
  page?: number;
  // "yyyy-MM-dd" date bounds on the document timestamp. Omitted values fall back
  // to a default trailing window on the backend.
  startDate?: string;
  endDate?: string;
  // Selected facet filters keyed by category (e.g. "cloud_type"). Values within a
  // category are OR-ed, categories are AND-ed. Unknown categories are rejected.
  filters?: Record<string, string[]>;
  sortBy?: TelemetrySortField;
  sortOrder?: ElasticsearchSortOrder;
}

// Run-level cluster/infrastructure metadata surfaced for an expanded row. All
// fields are optional; the backend omits any it did not find in the source doc.
export interface ClusterMetadata {
  // Object kind (e.g. "Pod", "ConfigMap") to count present in the cluster.
  kubernetes_objects_count?: Record<string, number>;
  network_plugins?: string[];
  total_node_count?: number;
  cloud_infrastructure?: string;
  cloud_type?: string;
  cluster_version?: string;
  major_version?: string;
  build_url?: string;
  fips_enabled?: boolean;
  tag?: string;
  etcd_encryption_enabled?: boolean;
  ipsec_enabled?: boolean;
  // Per-node-group summaries describing each distinct node role/shape.
  node_summary_infos?: NodeSummaryInfo[];
}

// One node-group summary krkn records per distinct node role/shape.
export interface NodeSummaryInfo {
  count: number;
  nodes_type: string;
  architecture: string;
  instance_type: string;
  kernel_version: string;
  kubelet_version: string;
  os_version: string;
}

// Recovery timings krkn records for a single pod that came back after a
// pod_disruption scenario. Times are fractional seconds.
export interface RecoveredPod {
  pod_name: string;
  namespace: string;
  total_recovery_time: number;
  pod_readiness_time: number;
  pod_rescheduling_time: number;
}

// Pods a scenario disrupted. Only recovered pods carry recovery timings, used by
// the pod-recovery chart.
export interface TelemetryAffectedPods {
  recovered?: RecoveredPod[];
}

// A single scenario within a telemetry run. parameters is left untyped because
// its shape varies by scenario type (e.g. application_outage vs pod-scenario).
export interface TelemetryScenarioDetail {
  scenario_type: string;
  start_timestamp: number;
  end_timestamp: number;
  exit_status: number;
  parameters?: Record<string, unknown>;
  // Per-pod recovery timings for pod_disruption scenarios; absent otherwise.
  affected_pods?: TelemetryAffectedPods;
}

export interface TelemetryDocument {
  run_uuid: string;
  scenario_type: string;
  // Epoch seconds; 0 when the scenario did not report a timestamp.
  start_timestamp: number;
  end_timestamp: number;
  namespace: string;
  // true = passed, false = failed.
  status: boolean;
  // Run-level cluster detail; absent when the source doc had no metadata.
  metadata?: ClusterMetadata;
  // Every scenario in the run, each with its raw parameters.
  scenarios?: TelemetryScenarioDetail[];
}

// Pass/fail aggregates across the whole matched window (not just the returned
// page). pass + fail can therefore exceed QueryTelemetryResponse.total.
export interface TelemetryStats {
  pass: number;
  fail: number;
  pass_percent: number; // 0-100
}

// One selectable value for a filter category, with its document count in the
// matched window. Populates the value multi-select.
export interface FacetOption {
  value: string;
  count: number;
}

export interface QueryTelemetryResponse {
  documents: TelemetryDocument[];
  total: number;
  stats: TelemetryStats;
  // Available filter values per category, derived from terms aggregations. Used
  // to populate the value multi-select. Because filters are applied in the query,
  // facets narrow as filters are selected.
  facets?: Record<string, FacetOption[]>;
}

export interface AlertDocument {
  id?: string;
  source: unknown;
}

export interface QueryAlertsResponse {
  documents: AlertDocument[];
  total: number;
  /** Present only when operator validated and applied requested server sort. */
  sortBy?: AlertSortField;
  sortOrder?: ElasticsearchSortOrder;
}

export interface QueryAlertsRequest {
  configName: string;
  size?: number;
  startDate?: string;
  endDate?: string;
  filters?: AlertFieldFilter[];
  sortBy?: AlertSortField;
  sortOrder?: ElasticsearchSortOrder;
}

// Cloud Credential Types

export type CloudCredentialProvider = 'aws' | 'gcp' | 'azure' | 'openstack' | 'baremetal' | 'vmware' | 'ibmcloud';

export interface CloudCredential {
  name: string;
  provider: CloudCredentialProvider;
  description?: string;
  groups?: string[];
  availableToAll?: boolean;
  createdAt?: string;
  createdBy?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface CreateCloudCredentialRequest {
  name: string;
  provider: CloudCredentialProvider;
  description?: string;
  groups?: string[];
  availableToAll?: boolean;
  // AWS
  awsAccessKeyId?: string;
  awsSecretAccessKey?: string;
  awsDefaultRegion?: string;
  // GCP (base64-encoded service account JSON)
  gcpServiceAccountJson?: string;
  // Azure
  azureTenantId?: string;
  azureClientId?: string;
  azureClientSecret?: string;
  azureSubscriptionId?: string;
  // OpenStack
  osAuthUrl?: string;
  osUsername?: string;
  osPassword?: string;
  osProjectName?: string;
  osDomainName?: string;
  // Baremetal (IPMI/BMC)
  bmcUser?: string;
  bmcPassword?: string;
  bmcAddr?: string;
  // VMware vSphere
  vsphereIp?: string;
  vsphereUsername?: string;
  vspherePassword?: string;
  // IBM Cloud
  ibmcUrl?: string;
  ibmcApikey?: string;
}

export interface UpdateCloudCredentialRequest {
  description?: string;
  groups?: string[];
  availableToAll?: boolean;
  // AWS
  awsAccessKeyId?: string;
  awsSecretAccessKey?: string;
  awsDefaultRegion?: string;
  // GCP
  gcpServiceAccountJson?: string;
  // Azure
  azureTenantId?: string;
  azureClientId?: string;
  azureClientSecret?: string;
  azureSubscriptionId?: string;
  // OpenStack
  osAuthUrl?: string;
  osUsername?: string;
  osPassword?: string;
  osProjectName?: string;
  osDomainName?: string;
  // Baremetal
  bmcUser?: string;
  bmcPassword?: string;
  bmcAddr?: string;
  // VMware
  vsphereIp?: string;
  vsphereUsername?: string;
  vspherePassword?: string;
  // IBM Cloud
  ibmcUrl?: string;
  ibmcApikey?: string;
}

export interface ListCloudCredentialsResponse {
  credentials: CloudCredential[];
  total: number;
}

export interface CloudCredentialOperationResponse {
  message: string;
  name?: string;
}

// krkn-visualize Installation Types

/**
 * VisualizeConfig - Configuration for a krkn-visualize (Grafana) installation
 */
export interface VisualizeConfig {
  /** Unique name for this visualize instance */
  name: string;
  /** Target cluster name where krkn-visualize will be deployed */
  targetCluster: string;
  /** Kubernetes namespace for deployment (default: krkn-visualize) */
  namespace: string;
  /** Name of the Elasticsearch config to use (optional) */
  elasticsearchConfigName?: string;
  /** Grafana admin password */
  grafanaPassword?: string;
  /** Prometheus URL (auto-detected for OpenShift if not provided) */
  prometheusUrl?: string;
  /** Prometheus bearer token (auto-generated for OpenShift if not provided) */
  prometheusBearerToken?: string;
  /** Current deployment status */
  status?: 'Pending' | 'Installing' | 'Ready' | 'Failed' | 'Deleting';
  /** Grafana dashboard URL (available after deployment) */
  grafanaUrl?: string;
  /** Error message if deployment failed */
  errorMessage?: string;
  /** When this instance was created */
  createdAt?: string;
  /** Who created this instance */
  createdBy?: string;
  /** Last update timestamp */
  updatedAt?: string;
}

/**
 * CreateVisualizeRequest - Request to create/install krkn-visualize
 */
export interface CreateVisualizeRequest {
  /** Unique name for this visualize instance */
  name: string;
  /** Target cluster name(s) - can be single or multiple */
  targetClusters: string[];
  /** Kubernetes namespace (defaults to krkn-visualize) */
  namespace?: string;
  /** Name of existing Elasticsearch config to use */
  elasticsearchConfigName?: string;
  /** Grafana admin password */
  grafanaPassword: string;
  /** Auto-detect Prometheus config for OpenShift (default: true) */
  autoDetectPrometheus?: boolean;
  /** Manual Prometheus URL (if autoDetect is false) */
  prometheusUrl?: string;
  /** Manual Prometheus bearer token (if autoDetect is false) */
  prometheusBearerToken?: string;
}

/**
 * ListVisualizeResponse - Response containing list of visualize instances
 */
export interface ListVisualizeResponse {
  instances: VisualizeConfig[];
  total: number;
}

/**
 * VisualizeOperationResponse - Response after create/update/delete operations
 */
export interface VisualizeOperationResponse {
  message: string;
  name?: string;
  grafanaUrl?: string;
}

/**
 * VisualizeLogsResponse - Response containing installation logs for a visualize instance
 */
export interface VisualizeLogsResponse {
  logs: string;
  status: string;
  podName?: string;
  jobName?: string;
}

/**
 * GrafanaDashboard - A dashboard installed in a krkn-visualize Grafana instance
 */
export interface GrafanaDashboard {
  /** Grafana's stable dashboard identifier */
  uid: string;
  /** Human-readable dashboard title */
  title: string;
  /** Grafana-relative dashboard path (e.g. /d/<uid>/<slug>) used for embedding */
  url: string;
  /** Grafana folder containing the dashboard (Chaos, General, k8s) */
  folderTitle?: string;
  /** Grafana search hit type; dashboards are "dash-db" */
  type?: string;
}

/**
 * VisualizeDashboardsResponse - Dashboards available in a visualize instance
 */
export interface VisualizeDashboardsResponse {
  dashboards: GrafanaDashboard[];
  total: number;
}
