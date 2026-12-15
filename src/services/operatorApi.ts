import { config } from '../config';
import { BaseApiClient, authenticatedFetch, isApiError } from '../utils/apiClient';
import type { PaginationMeta } from '../types/websocket';
import { parseRollbackAvailability } from './rollbackAvailability';
import type {
  CreateTargetResponse,
  ClustersResponse,
  NodesResponse,
  ClusterResourcesRequest,
  ClusterResourcesResponse,
  ScenariosRequest,
  ScenariosResponse,
  ScenarioDetail,
  ScenarioGlobals,
  ScenarioRunRequest,
  HealthResponse,
  CreateScenarioRunResponse,
  ScenarioRunStatusResponse,
  JobStatusResponse,
  JobsListResponse,
  ActiveRunsResponse,
  TerminalRequest,
  TerminalResponse,
  AvailableCommandsResponse,
  FileResponse,
  AvailableFilesResponse,
  CreateFileRequest,
  CreateFileResponse,
  UpdateFileRequest,
  UpdateFileResponse,
  DeleteFileResponse,
  GroupsListResponse,
  CategoriesListResponse,
  CategoryResponse,
  CreateCategoryRequest,
  UpdateCategoryRequest,
  DeleteCategoryResponse,
  CategoryEntityAssociationResponse,
  ResiliencyHistoryQueryRequest,
  ResiliencyHistoryQueryResponse,
  JobConfigResponse,
  UnifiedJobsResponse,
  ScenarioRunListResponse,
  ReportStatus,
  RollbackAvailability,
} from '../types/api';

class OperatorApiClient extends BaseApiClient {
  constructor() {
    super(config.apiBaseUrl);
  }

  private async fetchV2Json<T>(path: string, options: RequestInit = {}): Promise<T> {
    const response = await authenticatedFetch(`${config.apiV2BaseUrl}${path}`, options);
    if (!response.ok) {
      let message = `HTTP ${response.status}: ${response.statusText}`;
      try {
        const error = await response.json();
        if (error.message) message = error.message;
      } catch { /* use default message */ }
      const apiError = new Error(message) as Error & { status: number; statusText: string };
      apiError.status = response.status;
      apiError.statusText = response.statusText;
      throw apiError;
    }
    return response.json() as Promise<T>;
  }

  /**
   * POST /targets
   * Initialize a new target request
   * @returns Promise with UUID
   */
  async createTargetRequest(options: { signal?: AbortSignal } = {}): Promise<CreateTargetResponse> {
    return this.fetchJson<CreateTargetResponse>('/targets', {
      method: 'POST',
      ...(options.signal ? { signal: options.signal } : {}),
    });
  }

  /**
   * GET /targets/{uuid}
   * Check target request completion status
   * @param uuid - Target request UUID
   * @returns HTTP status code (202 = Accepted/pending, 200 = OK/completed)
   */
  async getTargetStatus(uuid: string, options: { signal?: AbortSignal } = {}): Promise<number> {
    const response = await this.fetch(`/targets/${uuid}`, options.signal ? { signal: options.signal } : {});
    return response.status;
  }

  /**
   * DELETE /targets/{uuid}
   * Delete a target request (cleanup)
   * @param uuid - Target request UUID
   * @returns Promise that resolves when deleted
   */
  async deleteTargetRequest(uuid: string): Promise<void> {
    await this.fetch(`/targets/${uuid}`, {
      method: 'DELETE',
    });
  }

  /**
   * POST /terminal
   * Execute a command on a remote cluster via kubectl/oc
   * @param request - Terminal request with cluster_id, operator_name, uuid, and command
   * @returns Promise with decoded stdout, stderr, and exit code
   */
  async executeTerminalCommand(request: TerminalRequest): Promise<{
    stdout: string;
    stderr: string;
    exitCode: number;
  }> {
    // Use fetch directly to access status codes
    const response = await this.fetch('/terminal', {
      method: 'POST',
      body: JSON.stringify(request),
    });

    // Handle HTTP error status codes with custom messages
    if (response.status === 404) {
      let message: string | undefined;
      try {
        const payload = await response.json() as { message?: unknown };
        if (typeof payload.message === 'string' && payload.message.trim()) message = payload.message.trim();
      } catch {
        // Non-JSON 404 responses (e.g., a missing route) retain the generic message.
      }
      throw new Error(message ?? `TERMINAL_ERROR:404:${request.command}`);
    }
    if (response.status === 403) {
      // Forbidden - user not authorized to execute this command
      throw new Error(`TERMINAL_ERROR:403:${request.command}`);
    }
    if (response.status === 500) {
      // Server error
      throw new Error(`TERMINAL_ERROR:500:${request.cluster_id}:${request.command}`);
    }

    // 400 means command executed but exited with non-zero code - this is OK, process normally
    // 200 means command executed successfully
    if (response.status !== 200 && response.status !== 400) {
      // Other HTTP errors
      throw new Error(`HTTP error ${response.status}`);
    }

    const payload = await response.json() as Record<string, unknown>;
    if (response.status === 400 && typeof payload.exit_code !== 'number') {
      const message = typeof payload.message === 'string' && payload.message.trim()
        ? payload.message.trim()
        : 'The terminal request was rejected.';
      throw new Error(message);
    }
    const data = payload as unknown as TerminalResponse;
    // Decode base64 stdout and stderr
    const stdout = data.stdout_base64 ? atob(data.stdout_base64) : '';
    const stderr = data.stderr_base64 ? atob(data.stderr_base64) : '';

    // For 400 status, the command failed but we still return the output
    // The exit_code will be > 0 and we'll show it in the terminal
    return {
      stdout,
      stderr,
      exitCode: data.exit_code,
    };
  }

  /**
   * GET /terminal/available-commands
   * Get list of available terminal commands and blocked flags
   * @returns Promise with available commands and blocked flags
   */
  async getAvailableTerminalCommands(): Promise<AvailableCommandsResponse> {
    return this.fetchJson<AvailableCommandsResponse>('/terminal/available-commands');
  }

  /**
   * GET /clusters?id={uuid}
   * Get list of available target clusters
   * @param uuid - Target request UUID
   * @returns Promise with clusters data
   */
  async getClusters(uuid: string, options: { signal?: AbortSignal } = {}): Promise<ClustersResponse> {
    return this.fetchJson<ClustersResponse>(
      `/clusters?id=${encodeURIComponent(uuid)}`,
      options.signal ? { signal: options.signal } : {},
    );
  }

  /**
   * GET /nodes?id={uuid}&cluster-name={clusterName}&operator-name={operatorName}
   * Get nodes from selected cluster
   * @param uuid - Target request UUID
   * @param clusterName - Cluster name
   * @param operatorName - Optional provider name for multi-provider targets
   * @returns Promise with nodes data
   */
  async getNodes(uuid: string, clusterName: string, operatorName?: string): Promise<NodesResponse> {
    const query = new URLSearchParams({ id: uuid, 'cluster-name': clusterName });
    if (operatorName) query.set('operator-name', operatorName);
    return this.fetchJson<NodesResponse>(`/nodes?${query.toString()}`);
  }

  /** List limited cluster resource metadata for scenario parameter suggestions. */
  async getClusterResources(request: ClusterResourcesRequest): Promise<ClusterResourcesResponse> {
    const query = new URLSearchParams({
      id: request.uuid,
      'cluster-name': request.clusterName,
      'operator-name': request.operatorName,
      resource: request.resource,
    });
    if (request.namespace) query.set('namespace', request.namespace);
    if (request.allNamespaces) query.set('all-namespaces', 'true');
    return this.fetchJson<ClusterResourcesResponse>(`/cluster-resources?${query.toString()}`);
  }

  /**
   * POST /scenarios
   * Get available chaos scenarios from registry
   * @param request - Scenarios request with optional registry authentication
   * @returns Promise with scenarios data
   */
  async getScenarios(request: ScenariosRequest): Promise<ScenariosResponse> {
    return this.fetchJson<ScenariosResponse>('/scenarios', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  /**
   * POST /scenarios/detail/{scenarioName}
   * Get scenario detail with form fields
   * @param scenarioName - Name of the scenario
   * @param request - Scenarios request with optional registry authentication
   * @returns Promise with scenario detail data
   */
  async getScenarioDetail(scenarioName: string, request: ScenariosRequest): Promise<ScenarioDetail> {
    return this.fetchJson<ScenarioDetail>(`/scenarios/detail/${encodeURIComponent(scenarioName)}`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  /**
   * POST /scenarios/globals/{scenarioName}
   * Get global parameters for a scenario
   * @param scenarioName - Name of the scenario
   * @param request - Scenarios request with optional registry authentication
   * @returns Promise with scenario globals data
   */
  async getScenarioGlobals(scenarioName: string, request: ScenariosRequest): Promise<ScenarioGlobals> {
    return this.fetchJson<ScenarioGlobals>(`/scenarios/globals/${encodeURIComponent(scenarioName)}`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  /**
   * POST /api/v1/scenarios/run
   * Create a new scenario run (NEW API: Returns scenarioRunName instead of job details)
   * @param request - Scenario run request with targetRequestId and targetClusters map
   * @returns Promise with scenarioRunName and basic info
   */
  async runScenario(request: ScenarioRunRequest): Promise<CreateScenarioRunResponse> {
    const hasScoredBaseline = request.resiliencyScoreEnabled === true && request.resiliencyScoreBaseline !== undefined;
    if (hasScoredBaseline) {
      let health: HealthResponse;
      try {
        health = await this.fetchJson<HealthResponse>('/health', { cache: 'no-store' });
      } catch {
        throw new Error('Unable to verify operator support for score baselines. Retry shortly. No run was submitted.');
      }
      if (health?.scenarioRunBaselineSupported !== true) {
        throw new Error('This operator API does not yet support score baselines. Retry after the operator update. No run was submitted.');
      }
    }

    try {
      return await this.fetchJson<CreateScenarioRunResponse>('/scenarios/run', {
        method: 'POST',
        body: JSON.stringify(request),
      });
    } catch (error) {
      if (hasScoredBaseline && isApiError(error) && error.status === 400 && error.message === 'Invalid request body') {
        throw new Error('The operator API rejected the scored run while it may still be updating. Retry shortly. No run was submitted.');
      }
      throw error;
    }
  }

  /**
   * GET /api/v1/scenarios/run/{scenarioRunName}
   * Get the status of a scenario run including all cluster jobs
   * @param scenarioRunName - Scenario run name returned from POST /scenarios/run
   * @returns Promise with full scenario run status
   */
  async getScenarioRunStatus(scenarioRunName: string): Promise<ScenarioRunStatusResponse> {
    return this.fetchJson<ScenarioRunStatusResponse>(`/scenarios/run/${encodeURIComponent(scenarioRunName)}`);
  }

  async getRollbackAvailability(scenarioRunName: string, jobId: string): Promise<RollbackAvailability> {
    return parseRollbackAvailability(await this.fetchJson<unknown>(`/scenarios/run/${encodeURIComponent(scenarioRunName)}/rollback/${encodeURIComponent(jobId)}`), jobId);
  }

  async startRollback(scenarioRunName: string, jobId: string): Promise<RollbackAvailability> {
    return parseRollbackAvailability(await this.fetchJson<unknown>(`/scenarios/run/${encodeURIComponent(scenarioRunName)}/rollback/${encodeURIComponent(jobId)}`, { method: 'POST' }), jobId);
  }

  /**
   * GET /api/v1/scenarios/run/jobs/{jobId}/config
   * Get the environment configuration used for a specific job
   * @param jobId - Job ID to get configuration for
   * @returns Promise with the job's environment configuration
   */
  async getJobConfig(jobId: string): Promise<JobConfigResponse> {
    return this.fetchJson<JobConfigResponse>(`/scenarios/run/replay/${encodeURIComponent(jobId)}`);
  }

  /**
   * GET /api/v1/scenarios/run/{scenarioRunName}/config
   * Get the configuration used to create a scenario run
   * @param scenarioRunName - Scenario run name
   * @returns Promise with the scenario run's environment configuration
   */
  async getScenarioRunConfig(scenarioRunName: string): Promise<JobConfigResponse> {
    return this.fetchJson<JobConfigResponse>(`/scenarios/run/${encodeURIComponent(scenarioRunName)}/config`);
  }

  /** Authorize replay of every original target before opening the replay wizard. */
  async getScenarioRunReplayConfig(scenarioRunName: string): Promise<JobConfigResponse> {
    return this.fetchJson<JobConfigResponse>(`/scenarios/run/${encodeURIComponent(scenarioRunName)}/config?intent=replay`);
  }

  /**
   * DELETE /api/v1/scenarios/run/{scenarioRunName}
   * Delete an entire scenario run and all its jobs
   * @param scenarioRunName - Scenario run name to delete
   * @returns Promise that resolves when deletion is complete
   */
  async deleteScenarioRun(scenarioRunName: string): Promise<void> {
    const response = await this.fetch(`/scenarios/run/${encodeURIComponent(scenarioRunName)}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      // Try to parse error message from response
      try {
        const error = await response.json();
        throw new Error(error.message || `HTTP ${response.status}: ${response.statusText}`);
      } catch (e) {
        // If JSON parsing fails, throw error with status code
        if (e instanceof Error && e.message.startsWith('HTTP')) {
          throw e;
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    }
  }

  /**
   * DELETE /api/v1/scenarios/run/jobs/{jobId}
   * Delete a specific job within a scenario run
   * @param jobId - Job ID to delete
   * @returns Promise that resolves when deletion is complete
   */
  async deleteJob(jobId: string): Promise<void> {
    const response = await this.fetch(`/scenarios/run/jobs/${encodeURIComponent(jobId)}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      // Try to parse error message from response
      try {
        const error = await response.json();
        throw new Error(error.message || `HTTP ${response.status}: ${response.statusText}`);
      } catch (e) {
        // If JSON parsing fails, throw error with status code
        if (e instanceof Error && e.message.startsWith('HTTP')) {
          throw e;
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    }
  }

  /**
   * GET /api/v1/scenarios/run
   * List all scenario runs with optional pagination.
   * When page/limit are omitted, all items are returned.
   */
  async listScenarioRuns(page?: number, limit?: number, options: { labelSelector?: string; signal?: AbortSignal } = {}): Promise<ScenarioRunListResponse> {
    try {
      const params = new URLSearchParams();
      if (page !== undefined) params.set('page', String(page));
      if (limit !== undefined) params.set('limit', String(limit));
      if (options.labelSelector) params.set('labelSelector', options.labelSelector);
      const query = params.toString();
      const path = `/scenarios/run${query ? `?${query}` : ''}`;

      const data = await this.fetchJson<{ scenarioRuns?: ScenarioRunStatusResponse[]; runs?: ScenarioRunStatusResponse[]; pagination?: PaginationMeta }>(path, { signal: options.signal });

      return {
        scenarioRuns: data.scenarioRuns || data.runs || [],
        pagination: data.pagination,
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes('404')) {
        return { scenarioRuns: [] };
      }
      throw error;
    }
  }

  /**
   * GET /scenarios/run
   * List all scenario jobs with optional filtering
   * @deprecated Use listScenarioRuns() instead
   * @param filters - Optional filters (status, scenarioName, clusterName)
   * @returns Promise with jobs list
   */
  async listJobs(filters?: {
    status?: string;
    scenarioName?: string;
    clusterName?: string;
  }): Promise<JobsListResponse> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.scenarioName) params.append('scenarioName', filters.scenarioName);
    if (filters?.clusterName) params.append('clusterName', filters.clusterName);

    const queryString = params.toString();
    const url = queryString ? `/scenarios/run?${queryString}` : '/scenarios/run';

    return this.fetchJson<JobsListResponse>(url);
  }

  /**
   * GET /scenarios/run/{jobId}
   * Get status of a running job
   * @deprecated Use getScenarioRunStatus() instead
   * @param jobId - Job ID to check
   * @returns Promise with job status
   */
  async getJobStatus(jobId: string): Promise<JobStatusResponse> {
    return this.fetchJson<JobStatusResponse>(`/scenarios/run/${encodeURIComponent(jobId)}`);
  }

  /**
   * DELETE /scenarios/run/{jobId}
   * Cancel a running job
   * @deprecated Will be replaced with scenario run level cancellation
   * @param jobId - Job ID to cancel
   * @returns Promise with final job status
   */
  async cancelJob(jobId: string): Promise<JobStatusResponse> {
    return this.fetchJson<JobStatusResponse>(`/scenarios/run/${encodeURIComponent(jobId)}`, {
      method: 'DELETE',
    });
  }

  /**
   * GET /scenarios/run/{jobId}/logs
   * Get streaming logs URL for a job
   * @param jobId - Job ID
   * @param follow - Whether to follow logs (stream)
   * @param tailLines - Number of lines to tail
   * @param timestamps - Whether to include timestamps
   * @returns URL for streaming logs
   */
  getJobLogsUrl(jobId: string, follow: boolean = true, tailLines?: number, timestamps: boolean = false): string {
    const params = new URLSearchParams();
    if (follow) {
      params.append('follow', 'true');
    }
    if (tailLines !== undefined) {
      params.append('tailLines', tailLines.toString());
    }
    if (timestamps) {
      params.append('timestamps', 'true');
    }

    // Return URL with query params only if there are any
    const queryString = params.toString();
    return queryString
      ? `${this.baseUrl}/scenarios/run/${encodeURIComponent(jobId)}/logs?${queryString}`
      : `${this.baseUrl}/scenarios/run/${encodeURIComponent(jobId)}/logs`;
  }

  /**
   * Validate targetClusters map for scenario run request
   * @param targetClusters - Map of provider names to cluster names arrays
   * @returns Array of validation error messages (empty if valid)
   */
  validateTargetClusters(targetClusters: { [providerName: string]: string[] }): string[] {
    const errors: string[] = [];

    if (!targetClusters || Object.keys(targetClusters).length === 0) {
      errors.push('At least one provider with clusters is required');
      return errors;
    }

    const allClusterNames: string[] = [];

    for (const [providerName, clusterNames] of Object.entries(targetClusters)) {
      // Provider name cannot be empty
      if (!providerName || providerName.trim() === '') {
        errors.push('Provider names cannot be empty');
      }

      // Each provider must have at least one cluster
      if (!clusterNames || clusterNames.length === 0) {
        errors.push(`Provider '${providerName}' must have at least one cluster`);
      }

      // Cluster names cannot be empty
      if (clusterNames.some(name => !name || name.trim() === '')) {
        errors.push(`Provider '${providerName}' has empty cluster names`);
      }

      allClusterNames.push(...clusterNames);
    }

    // Check for duplicate cluster names across providers
    const uniqueNames = new Set(allClusterNames);
    if (uniqueNames.size !== allClusterNames.length) {
      // Find duplicates
      const counts: { [name: string]: string[] } = {};
      Object.entries(targetClusters).forEach(([provider, clusters]) => {
        clusters.forEach(cluster => {
          if (!counts[cluster]) {
            counts[cluster] = [];
          }
          counts[cluster].push(provider);
        });
      });

      Object.entries(counts).forEach(([cluster, providers]) => {
        if (providers.length > 1) {
          errors.push(`Cluster '${cluster}' appears in multiple providers: ${providers.join(', ')}`);
        }
      });
    }

    return errors;
  }

  /**
   * GET /api/v1/dashboard/active-runs
   * Get information about currently active scenario runs across all clusters
   * @returns Promise with active runs data including total counts and cluster-to-runs mapping
   */
  async getActiveRuns(): Promise<ActiveRunsResponse> {
    return this.fetchJson<ActiveRunsResponse>('/dashboard/active-runs');
  }

  // ============================================================================
  // Groups API
  // ============================================================================

  /**
   * GET /api/v1/groups
   * Get all groups available in the system
   * @returns Promise with response containing groups array
   */
  async getGroups(): Promise<GroupsListResponse> {
    return this.fetchJson<GroupsListResponse>('/groups');
  }

  // ============================================================================
  // Category Management API (v2)
  // ============================================================================

  /** List categories visible to the current user. */
  async getCategories(): Promise<CategoriesListResponse> {
    return this.fetchV2Json<CategoriesListResponse>('/categories');
  }

  /** Get one category by its immutable name. */
  async getCategory(name: string): Promise<CategoryResponse> {
    return this.fetchV2Json<CategoryResponse>(`/categories/${encodeURIComponent(name)}`);
  }

  /** Create a category with public or group visibility. */
  async createCategory(request: CreateCategoryRequest): Promise<CategoryResponse> {
    return this.fetchV2Json<CategoryResponse>('/categories', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  /** Update a category's color and visibility. Its name cannot be changed. */
  async updateCategory(name: string, request: UpdateCategoryRequest): Promise<CategoryResponse> {
    return this.fetchV2Json<CategoryResponse>(`/categories/${encodeURIComponent(name)}`, {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  /** Delete a category by its immutable name. */
  async deleteCategory(name: string): Promise<DeleteCategoryResponse> {
    return this.fetchV2Json<DeleteCategoryResponse>(`/categories/${encodeURIComponent(name)}`, {
      method: 'DELETE',
    });
  }

  /** Add or remove one category association from a scenario or graph run. */
  async updateCategoryAssociation(
    category: string,
    entityType: 'scenario-runs' | 'graph-runs',
    entityName: string,
    associated: boolean,
  ): Promise<CategoryEntityAssociationResponse> {
    const method = associated ? 'PUT' : 'DELETE';
    return this.fetchV2Json<CategoryEntityAssociationResponse>(
      `/categories/${encodeURIComponent(category)}/entities/${entityType}/${encodeURIComponent(entityName)}`,
      { method },
    );
  }

  /** Query score history across selected visible categories and clusters. */
  async queryResiliencyHistory(
    request: ResiliencyHistoryQueryRequest,
  ): Promise<ResiliencyHistoryQueryResponse> {
    return this.fetchV2Json<ResiliencyHistoryQueryResponse>('/resiliency-history', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  // ============================================================================
  // File Management API
  // ============================================================================

  /**
   * GET /api/v1/files/available
   * Get files available to the current user (based on groups)
   * @returns Promise with response containing minimal file info array
   */
  async getAvailableFiles(
    filePurpose?: string,
    options: { signal?: AbortSignal } = {},
  ): Promise<AvailableFilesResponse> {
    const query = filePurpose ? `?filePurpose=${encodeURIComponent(filePurpose)}` : '';
    return this.fetchJson<AvailableFilesResponse>(
      `/files/available${query}`,
      options.signal ? { signal: options.signal } : {},
    );
  }

  /**
   * GET /api/v1/files
   * Get all files (admin can see all, users see their groups)
   * @returns Promise with response containing minimal file info array
   * @deprecated Use getAvailableFiles() instead
   */
  async getAllFiles(): Promise<AvailableFilesResponse> {
    return this.fetchJson<AvailableFilesResponse>('/files');
  }

  /**
   * GET /api/v1/files/{fileId}
   * Get details of a specific file
   * @param fileId - File UUID
   * @returns Promise with full file details
   */
  async getFile(fileId: string, options: { signal?: AbortSignal } = {}): Promise<FileResponse> {
    return this.fetchJson<FileResponse>(
      `/files/${encodeURIComponent(fileId)}`,
      options.signal ? { signal: options.signal } : {},
    );
  }

  /**
   * POST /api/v1/files
   * Create a new file (permissions enforced by backend)
   * @param request - File creation request
   * @returns Promise with created file response (message + fileId)
   */
  async createFile(request: CreateFileRequest): Promise<CreateFileResponse> {
    return this.fetchJson<CreateFileResponse>('/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
  }

  /**
   * PUT /api/v1/files/{fileId}
   * Update an existing file (permissions enforced by backend)
   * @param fileId - File UUID
   * @param request - File update request
   * @returns Promise with update response (message + fileId)
   */
  async updateFile(fileId: string, request: UpdateFileRequest): Promise<UpdateFileResponse> {
    return this.fetchJson<UpdateFileResponse>(`/files/${encodeURIComponent(fileId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
  }

  /**
   * DELETE /api/v1/files/{fileId}
   * Delete a file (permissions enforced by backend)
   * @param fileId - File UUID
   * @returns Promise with delete response (message)
   */
  async deleteFile(fileId: string): Promise<DeleteFileResponse> {
    return this.fetchJson<DeleteFileResponse>(`/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
    });
  }

  /**
   * GET /api/v2/jobs
   * List unified jobs (scenario runs + graph runs) with optional pagination and category filters.
   * Repeated category parameters match jobs assigned to any selected category.
   * When page/limit are omitted, all matching items are returned.
   */
  async listUnifiedJobs(page?: number, limit?: number, categories: string[] = []): Promise<UnifiedJobsResponse> {
    const params = new URLSearchParams();
    if (page !== undefined) params.set('page', String(page));
    if (limit !== undefined) params.set('limit', String(limit));
    categories.forEach((category) => params.append('category', category));
    const query = params.toString();
    const url = `${config.apiV2BaseUrl}/jobs${query ? `?${query}` : ''}`;

    try {
      const response = await authenticatedFetch(url);
      if (!response.ok) {
        if (response.status === 404) {
          return { jobs: [], pagination: { page: 0, limit: 0, total: 0, totalPages: 0 }, stats: { totalJobs: 0, succeededJobs: 0, failedJobs: 0 } };
        }
        let message = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const error = await response.json();
          if (error.message) message = error.message;
        } catch { /* use default message */ }
        throw new Error(message);
      }
      return response.json();
    } catch (error) {
      if (error instanceof Error && error.message.includes('404')) {
        return { jobs: [], pagination: { page: 0, limit: 0, total: 0, totalPages: 0 }, stats: { totalJobs: 0, succeededJobs: 0, failedJobs: 0 } };
      }
      throw error;
    }
  }

  async getReportStatus(runId: string): Promise<ReportStatus> {
    return this.fetchJson<ReportStatus>(`/scenarios/run/${encodeURIComponent(runId)}/reports/status`);
  }

  private async downloadReport(runId: string, format: 'html' | 'pdf'): Promise<Blob> {
    const response = await this.fetch(`/scenarios/run/${encodeURIComponent(runId)}/reports/summary.${format}`);
    if (!response.ok) {
      throw new Error(`Failed to download ${format.toUpperCase()} report: ${response.statusText}`);
    }
    return response.blob();
  }

  async downloadReportHTML(runId: string): Promise<Blob> {
    return this.downloadReport(runId, 'html');
  }

  async downloadReportPDF(runId: string): Promise<Blob> {
    return this.downloadReport(runId, 'pdf');
  }
}

// Export singleton instance
export const operatorApi = new OperatorApiClient();
