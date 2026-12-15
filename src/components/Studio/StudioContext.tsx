/**
 * StudioContext - State management for Chaos Scenario Studio
 *
 * Provides:
 * - Workflow state (nodes, edges)
 * - Node CRUD operations
 * - Edge management with validation
 * - Autosave to localStorage
 */

/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useCallback, useEffect, useMemo, ReactNode, useRef } from 'react';
import type { StudioNode, StudioEdge, StudioWorkflow, StudioAutosave, GraphScenarioNode } from '../../types/api';
import type { CategoryResponse } from '../../types/api';
import type { CategoryLoadStatus } from '../../hooks/useVisibleCategories';
import { isCloudEnvVar } from '../../utils/cloudProviderUtils';
import { workflowsApi } from '../../services/workflowsApi';
import { AUTOSAVE_VERSION, saveAutosave, clearAutosave } from './studioAutosave';

const AUTOSAVE_INTERVAL = 30000; // 30 seconds

export interface SavedWorkflowMetadata {
  workflowId: string;
  workflowName: string;
  description?: string;
  availableToAll: boolean;
  groups?: string[];
  categories?: string[];
  savedAt: string;
}

export function normalizeCategoryNames(categories: string[] = []): string[] {
  return [...new Set(categories)].sort();
}

export function mergeVisibleCategorySelection(
  savedCategories: string[] = [],
  selectedCategories: string[],
  visibleCategories: CategoryResponse[],
): string[] {
  const visibleNames = new Set(visibleCategories.map((category) => category.name));
  const hiddenCategories = savedCategories.filter((name) => !visibleNames.has(name));
  const visibleSelection = selectedCategories.filter((name) => visibleNames.has(name));
  return normalizeCategoryNames([...hiddenCategories, ...visibleSelection]);
}

function workflowSnapshot(workflow: StudioWorkflow, categories: string[]): string {
  return JSON.stringify({ workflow, categories: normalizeCategoryNames(categories) });
}

/**
 * Build the executable graph from the current workflow canvas.
 * Only includes configured nodes; unconfigured nodes are silently skipped.
 */
export function buildGraph(workflow: StudioWorkflow): { [nodeId: string]: GraphScenarioNode } {
  const graph: { [nodeId: string]: GraphScenarioNode } = {};

  workflow.nodes.forEach(node => {
    if (node.status === 'configured' && node.config) {
      const incomingEdge = workflow.edges.find(e => e.target === node.nodeId);

      const env: { [key: string]: string } = {};
      if (node.config.scenarioFormValues) {
        Object.entries(node.config.scenarioFormValues).forEach(([key, value]) => {
          // "Use default" removes the key; never stringify undefined into env.
          if (value === undefined || value === null) return;
          env[key] = String(value);
        });
      }
      if (node.config.globalFormValues) {
        Object.entries(node.config.globalFormValues).forEach(([key, value]) => {
          if (value === undefined || value === null) return;
          env[key] = String(value);
        });
      }

      // Managed-file selections must not reach the operator as bare fileIds:
      // each one becomes env[variable] = mountPath (the path the scenario
      // reads) plus a volumes[fileId] = mountPath entry (the mount itself).
      const volumes: { [fileId: string]: string } = { ...node.config.volumes };
      if (node.config.fileMounts) {
        Object.entries(node.config.fileMounts).forEach(([variable, mount]) => {
          env[variable] = mount.mountPath;
          volumes[mount.fileId] = mount.mountPath;
        });
      }

      if (node.config.cloudCredentialRef) {
        for (const key of Object.keys(env)) {
          if (isCloudEnvVar(key)) {
            delete env[key];
          }
        }
      }

      graph[node.nodeId] = {
        ...(node.nodeType === 'trigger' ? { nodeType: 'trigger' as const } : {}),
        scenario: {
          name: node.config.scenarioName,
          private: node.config.registryType === 'private',
          ...(node.config.registryType === 'private' && node.config.registryConfig.registryName
            ? { registryName: node.config.registryConfig.registryName }
            : {}),
        },
        env,
        volumes: Object.keys(volumes).length > 0 ? volumes : undefined,
        workspace: node.config.workspace,
        rollbackEnabled: node.config.rollbackEnabled,
        depends_on: incomingEdge?.source,
        ...(node.nodeType !== 'trigger' ? { resiliencyWeight: node.config.resiliencyWeight ?? 1 } : {}),
        cloudCredentialRef: node.config.cloudCredentialRef,
      };
    }
  });

  return graph;
}

/**
 * Detect managed-file selections that would silently lose a mount. The
 * graph's volumes map is keyed by fileId, so one file selected for two
 * different mount paths can only keep one of them. The dropdowns block
 * this at selection time, but imported or hand-edited workflows can still
 * carry the conflict — refuse the export instead of silently dropping a
 * mount. Hand-edited node.config.volumes entries are checked too, since
 * buildGraph merges them with the fileMounts selections.
 */
export function findFileMountConflicts(workflow: StudioWorkflow): string[] {
  const errors: string[] = [];
  workflow.nodes.forEach((node) => {
    if (node.status !== 'configured' || !node.config) return;
    const pathsByFileId = new Map<string, Set<string>>();
    const variablesByFileId = new Map<string, string[]>();
    const record = (fileId: string, mountPath: string, variable: string) => {
      const paths = pathsByFileId.get(fileId) ?? new Set<string>();
      paths.add(mountPath);
      pathsByFileId.set(fileId, paths);
      const variables = variablesByFileId.get(fileId) ?? [];
      variables.push(variable);
      variablesByFileId.set(fileId, variables);
    };
    if (node.config.volumes) {
      Object.entries(node.config.volumes).forEach(([fileId, mountPath]) => record(fileId, mountPath, 'volumes'));
    }
    if (node.config.fileMounts) {
      Object.entries(node.config.fileMounts).forEach(([variable, mount]) =>
        record(mount.fileId, mount.mountPath, variable));
    }
    for (const [fileId, paths] of pathsByFileId) {
      if (paths.size > 1) {
        const variables = variablesByFileId.get(fileId) ?? [];
        errors.push(
          `Node "${node.nodeId}" mounts file ${fileId} at two different paths ` +
          `(${[...paths].join(', ')}) for fields ${variables.join(', ')}. ` +
          'A managed file can only be mounted at one path per node — clear one selection or choose a different file.',
        );
      }
    }
  });
  return errors;
}

/**
 * Build the executable graph for persistence, refusing to produce one that
 * would silently lose a file mount. Every path that stores or exports a
 * graph — SaveWorkflowModal (create), WorkflowDetailsPanel (update),
 * exportWorkflow, and saveWorkflowToCluster — must go through this, so a
 * workflow with conflicting mounts (possible via import or hand-edited
 * layouts) can never be stored with a graph that diverges from its
 * studioLayout.
 */
export function buildValidatedGraph(
  workflow: StudioWorkflow,
  action: 'save' | 'export' = 'save',
): { graph: { [nodeId: string]: GraphScenarioNode } } | { error: string } {
  const mountConflicts = findFileMountConflicts(workflow);
  if (mountConflicts.length > 0) {
    return { error: `Cannot ${action}: ${mountConflicts.join(' ')}` };
  }
  return { graph: buildGraph(workflow) };
}

interface StudioContextType {
  workflow: StudioWorkflow;
  selectedCategories: string[];
  setSelectedCategories: (categories: string[]) => void;
  visibleCategories: CategoryResponse[];
  categoryLoadStatus: CategoryLoadStatus;
  setCategoryCatalog: (categories: CategoryResponse[], status: CategoryLoadStatus) => void;
  savedWorkflow: SavedWorkflowMetadata | null;
  addNode: () => void;
  addTriggerNode: () => void;
  updateNode: (nodeId: string, updates: Partial<StudioNode>) => void;
  deleteNode: (nodeId: string) => void;
  cloneNode: (sourceNodeId: string, newNodeId: string) => void;
  addEdge: (source: string, target: string) => { valid: boolean; error?: string; warning?: string };
  deleteEdge: (edgeId: string) => void;
  validateConnection: (source: string, target: string) => { valid: boolean; error?: string; warning?: string };
  validateNodeId: (nodeId: string, excludeId?: string) => { valid: boolean; error?: string };
  exportWorkflow: () => { graph: { [nodeId: string]: GraphScenarioNode }; studioLayout: StudioWorkflow; metadata: { exportedAt: string; nodeCount: number } } | { error: string };
  clearWorkflow: () => void;
  importWorkflow: (workflow: StudioWorkflow) => void;
  setSavedWorkflow: (meta: SavedWorkflowMetadata, workflowState?: StudioWorkflow) => void;
  saveWorkflowToCluster: () => Promise<void>;
  clearSavedWorkflow: () => void;
  loadWorkflow: (workflow: StudioWorkflow, meta: SavedWorkflowMetadata, selectedCategories?: string[]) => void;
  isDirty: boolean;
  isEditingDetails: boolean;
  setIsEditingDetails: (editing: boolean) => void;
}

const StudioContext = createContext<StudioContextType | undefined>(undefined);

interface StudioProviderProps {
  children: ReactNode;
  initialWorkflow?: StudioWorkflow;
  initialCategories?: string[];
}

export function StudioProvider({ children, initialWorkflow, initialCategories = [] }: StudioProviderProps) {
  const [workflow, setWorkflow] = useState<StudioWorkflow>(
    initialWorkflow || {
      nodes: [],
      edges: [],
      nextNodeNumber: 1,
    }
  );
  const [selectedCategories, setSelectedCategories] = useState<string[]>(initialCategories);
  const [visibleCategories, setVisibleCategories] = useState<CategoryResponse[]>([]);
  const [categoryLoadStatus, setCategoryLoadStatus] = useState<CategoryLoadStatus>('loading');
  const [savedWorkflow, setSavedWorkflowState] = useState<SavedWorkflowMetadata | null>(null);
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState<string | null>(null);

  // Use refs to access latest state without re-creating interval
  const workflowRef = useRef(workflow);
  workflowRef.current = workflow;
  const selectedCategoriesRef = useRef(selectedCategories);
  selectedCategoriesRef.current = selectedCategories;
  const visibleCategoriesRef = useRef(visibleCategories);
  visibleCategoriesRef.current = visibleCategories;
  const categoryLoadStatusRef = useRef(categoryLoadStatus);
  categoryLoadStatusRef.current = categoryLoadStatus;
  const savedWorkflowRef = useRef(savedWorkflow);
  savedWorkflowRef.current = savedWorkflow;

  const isDirty = useMemo(() => {
    if (!savedWorkflow || !lastSavedSnapshot) return false;
    return workflowSnapshot(workflow, selectedCategories) !== lastSavedSnapshot;
  }, [savedWorkflow, lastSavedSnapshot, selectedCategories, workflow]);

  const setCategoryCatalog = useCallback((categories: CategoryResponse[], status: CategoryLoadStatus) => {
    setVisibleCategories(categories);
    setCategoryLoadStatus(status);
  }, []);

  useEffect(() => {
    if (categoryLoadStatus !== 'ready') return;
    const visibleNames = new Set(visibleCategories.map((category) => category.name));
    setSelectedCategories((current) => {
      const filtered = current.filter((name) => visibleNames.has(name));
      setLastSavedSnapshot((snapshot) => {
        if (!snapshot) return snapshot;
        try {
          const parsed = JSON.parse(snapshot) as { workflow: StudioWorkflow; categories?: string[] };
          if (JSON.stringify(normalizeCategoryNames(parsed.categories ?? [])) !== JSON.stringify(normalizeCategoryNames(current))) {
            return snapshot;
          }
          return workflowSnapshot(parsed.workflow, filtered);
        } catch {
          return snapshot;
        }
      });
      return filtered;
    });
  }, [categoryLoadStatus, visibleCategories]);

  // Autosave to localStorage only for unsaved workflows (no cluster workflow)
  useEffect(() => {
    const interval = setInterval(() => {
      const currentWorkflow = workflowRef.current;
      if (currentWorkflow.nodes.length > 0 && savedWorkflowRef.current === null) {
        const autosave: StudioAutosave = {
          workflow: currentWorkflow,
          categories: selectedCategoriesRef.current,
          timestamp: Date.now(),
          version: AUTOSAVE_VERSION,
        };
        saveAutosave(autosave);
      }
    }, AUTOSAVE_INTERVAL);

    return () => clearInterval(interval);
  }, []); // Empty deps - interval never re-created

  // Add new unconfigured node
  const addNode = useCallback(() => {
    const newNode: StudioNode = {
      nodeId: `node-${workflow.nextNodeNumber}`,
      status: 'unconfigured',
      position: {
        x: 100 + (workflow.nextNodeNumber - 1) * 300,
        y: 200,
      },
    };

    setWorkflow(prev => ({
      ...prev,
      nodes: [...prev.nodes, newNode],
      nextNodeNumber: prev.nextNodeNumber + 1,
    }));
  }, [workflow.nextNodeNumber]);

  const addTriggerNode = useCallback(() => {
    const newNode: StudioNode = {
      nodeId: `node-${workflow.nextNodeNumber}`,
      nodeType: 'trigger',
      status: 'unconfigured',
      position: { x: 100 + (workflow.nextNodeNumber - 1) * 300, y: 200 },
    };
    setWorkflow(prev => ({ ...prev, nodes: [...prev.nodes, newNode], nextNodeNumber: prev.nextNodeNumber + 1 }));
  }, [workflow.nextNodeNumber]);

  // Update node (used for configuration, position changes, etc.)
  const updateNode = useCallback((nodeId: string, updates: Partial<StudioNode>) => {
    setWorkflow(prev => {
      // Check if nodeId is being changed
      const newNodeId = updates.nodeId;
      const isNodeIdChanging = newNodeId && newNodeId !== nodeId;

      const updatedNodes = prev.nodes.map(node =>
        node.nodeId === nodeId ? { ...node, ...updates } : node
      );

      let updatedEdges = prev.edges;

      // If nodeId changed, update all edges referencing this node
      if (isNodeIdChanging && newNodeId) {
        updatedEdges = prev.edges.map(edge => {
          if (edge.source === nodeId) {
            return { ...edge, source: newNodeId };
          }
          if (edge.target === nodeId) {
            return { ...edge, target: newNodeId, id: `${edge.source}-${newNodeId}` };
          }
          return edge;
        });
      }

      return {
        ...prev,
        nodes: updatedNodes,
        edges: updatedEdges,
      };
    });
  }, []);

  // Delete node and its edges
  const deleteNode = useCallback((nodeId: string) => {
    setWorkflow(prev => ({
      ...prev,
      nodes: prev.nodes.filter(n => n.nodeId !== nodeId),
      edges: prev.edges.filter(e => e.source !== nodeId && e.target !== nodeId),
    }));
  }, []);

  // Clone node (copy config, not dependencies)
  const cloneNode = useCallback((sourceNodeId: string, newNodeId: string) => {
    setWorkflow(prev => {
      const sourceNode = prev.nodes.find(n => n.nodeId === sourceNodeId);

      if (!sourceNode || sourceNode.status !== 'configured') {
        return prev; // No changes
      }

      const clonedNode: StudioNode = {
        nodeId: newNodeId,
        nodeType: sourceNode.nodeType ?? sourceNode.config?.nodeType,
        status: 'configured',
        config: sourceNode.config ? { ...sourceNode.config } : undefined,
        position: {
          x: sourceNode.position.x + 50,
          y: sourceNode.position.y + 50,
        },
      };

      return {
        ...prev,
        nodes: [...prev.nodes, clonedNode],
      };
    });
  }, []);

  // Validate node ID
  const validateNodeId = useCallback((nodeId: string, excludeId?: string): { valid: boolean; error?: string } => {
    const pattern = /^[a-z0-9-]{5,25}$/;
    if (!pattern.test(nodeId)) {
      return {
        valid: false,
        error: 'Node ID must be 5-25 characters: lowercase letters, numbers, and hyphens only',
      };
    }

    const exists = workflow.nodes.some(n => n.nodeId === nodeId && n.nodeId !== excludeId);
    if (exists) {
      return {
        valid: false,
        error: 'Node ID already exists',
      };
    }

    return { valid: true };
  }, [workflow.nodes]);

  // Validate connection (checks for cycles and dependency limits)
  const validateConnection = useCallback((source: string, target: string): { valid: boolean; error?: string; warning?: string } => {
    // Check if both nodes exist
    const sourceNode = workflow.nodes.find(n => n.nodeId === source);
    const targetNode = workflow.nodes.find(n => n.nodeId === target);

    if (!sourceNode || !targetNode) {
      return { valid: false, error: 'Source or target node not found' };
    }

    // IMPORTANT: Source node MUST be configured to create edges
    if (sourceNode.status !== 'configured') {
      return { valid: false, error: 'Source node must be configured before creating connections' };
    }

    // Check if edge already exists
    const edgeExists = workflow.edges.some(e => e.source === source && e.target === target);
    if (edgeExists) {
      return { valid: false, error: 'Connection already exists' };
    }

    // IMPORTANT: GraphScenarioNode supports only ONE dependency per node (depends_on: string)
    // Check if target already has an incoming edge
    const targetHasDependency = workflow.edges.some(e => e.target === target);
    if (targetHasDependency) {
      return { valid: false, error: 'Node can only have one dependency (krknctl limitation)' };
    }

    // IMPORTANT: Target node MUST be configured to create valid connections
    // This prevents edge creation but ReactFlow will show visual feedback during drag
    if (targetNode.status !== 'configured') {
      return { valid: false, error: 'Target node must be configured before creating connections' };
    }

    // Build graph with new edge to check for cycles
    const testEdges = [...workflow.edges, { id: `${source}-${target}`, source, target }];
    const graph: { [nodeId: string]: GraphScenarioNode } = {};

    workflow.nodes.forEach(node => {
      if (node.status === 'configured') {
        const dependencies = testEdges
          .filter(e => e.target === node.nodeId)
          .map(e => e.source);

        graph[node.nodeId] = {
          name: node.config?.scenarioName || node.nodeId,
          depends_on: dependencies.length === 1 ? dependencies[0] : undefined,
        };
      }
    });

    // Use graphRunsApi cycle detection
    const circularErrors = detectCircularDependencies(graph);
    if (circularErrors.length > 0) {
      return { valid: false, error: circularErrors[0] };
    }

    return { valid: true };
  }, [workflow.nodes, workflow.edges]);

  // Add edge (dependency)
  const addEdge = useCallback((source: string, target: string): { valid: boolean; error?: string; warning?: string } => {
    const validation = validateConnection(source, target);
    if (!validation.valid) {
      return validation;
    }

    const newEdge: StudioEdge = {
      id: `${source}-${target}`,
      source,
      target,
    };

    setWorkflow(prev => ({
      ...prev,
      edges: [...prev.edges, newEdge],
    }));

    return { valid: true };
  }, [validateConnection]);

  // Delete edge
  const deleteEdge = useCallback((edgeId: string) => {
    setWorkflow(prev => ({
      ...prev,
      edges: prev.edges.filter(e => e.id !== edgeId),
    }));
  }, []);

  // Export workflow to GraphRunSpec format (krknctl compatible).
  // The `studioLayout` carries full canvas fidelity (positions, status, config)
  // so an exported file can be re-imported losslessly; `graph` remains the
  // executable krknctl form.
  const exportWorkflow = useCallback((): { graph: { [nodeId: string]: GraphScenarioNode }; studioLayout: StudioWorkflow; metadata: { exportedAt: string; nodeCount: number } } | { error: string } => {
    // Validate: all nodes must be configured
    const unconfiguredNodes = workflow.nodes.filter(n => n.status !== 'configured');
    if (unconfiguredNodes.length > 0) {
      return {
        error: `Cannot export: ${unconfiguredNodes.length} node(s) are not configured yet (${unconfiguredNodes.map(n => n.nodeId).join(', ')})`,
      };
    }

    // Validate: no file may be mounted at two paths in one node — buildGraph
    // could only keep one and the other would be silently lost.
    const graphResult = buildValidatedGraph(workflow, 'export');
    if ('error' in graphResult) {
      return { error: graphResult.error };
    }

    return {
      graph: graphResult.graph,
      studioLayout: workflow,
      metadata: {
        exportedAt: new Date().toISOString(),
        nodeCount: workflow.nodes.length,
      },
    };
  }, [workflow]);

  const setSavedWorkflow = useCallback((meta: SavedWorkflowMetadata, workflowState?: StudioWorkflow) => {
    const categories = meta.categories !== undefined
      ? (categoryLoadStatusRef.current === 'ready'
        ? meta.categories.filter((name) => visibleCategoriesRef.current.some((category) => category.name === name))
        : meta.categories)
      : selectedCategoriesRef.current;
    if (meta.categories !== undefined) {
      setSelectedCategories(categories);
    }
    setSavedWorkflowState(meta);
    setLastSavedSnapshot(workflowSnapshot(workflowState ?? workflowRef.current, categories));
    clearAutosave();
  }, []);

  const saveWorkflowToCluster = useCallback(async () => {
    const wf = savedWorkflowRef.current;
    if (!wf) throw new Error('No saved workflow to update');
    const snapshot = { ...workflowRef.current };
    const categories = categoryLoadStatusRef.current === 'ready'
      ? mergeVisibleCategorySelection(wf.categories, selectedCategoriesRef.current, visibleCategoriesRef.current)
      : wf.categories ?? selectedCategoriesRef.current;
    const graphResult = buildValidatedGraph(snapshot);
    if ('error' in graphResult) {
      throw new Error(graphResult.error);
    }
    await workflowsApi.updateWorkflow(wf.workflowId, {
      workflowName: wf.workflowName,
      graph: graphResult.graph,
      studioLayout: snapshot,
      description: wf.description,
      availableToAll: wf.availableToAll,
      groups: wf.groups,
      categories,
    });
    const metadata = {
      ...wf,
      categories,
      savedAt: new Date().toISOString(),
    };
    setSavedWorkflowState(metadata);
    setLastSavedSnapshot(workflowSnapshot(snapshot, categories));
    clearAutosave();
  }, []);

  const clearSavedWorkflow = useCallback(() => {
    setSavedWorkflowState(null);
  }, []);

  const loadWorkflow = useCallback((newWorkflow: StudioWorkflow, meta: SavedWorkflowMetadata, selected = meta.categories ?? []) => {
    setWorkflow(newWorkflow);
    setSelectedCategories(selected);
    setSavedWorkflowState(meta);
    setLastSavedSnapshot(workflowSnapshot(newWorkflow, selected));
    setIsEditingDetails(false);
    clearAutosave();
  }, []);

  // Import a workflow from an uploaded file as a fresh, UNSAVED workflow.
  // Unlike loadWorkflow (cluster templates), this does not set savedWorkflow, so
  // the imported workflow is treated as new local work until explicitly saved.
  const importWorkflow = useCallback((newWorkflow: StudioWorkflow) => {
    setWorkflow(newWorkflow);
    setSavedWorkflowState(null);
    setLastSavedSnapshot(null);
    setIsEditingDetails(false);
    // Clear the prior autosave, then persist the imported workflow immediately so
    // it survives a reload before the periodic autosave interval next fires. The
    // interval keeps saving later edits (see the autosave useEffect above).
    clearAutosave();
    if (newWorkflow.nodes.length > 0) {
      saveAutosave({
        workflow: newWorkflow,
        timestamp: Date.now(),
        version: AUTOSAVE_VERSION,
      });
    }
  }, []);

  const clearWorkflow = useCallback(() => {
    setWorkflow({
      nodes: [],
      edges: [],
      nextNodeNumber: 1,
    });
    setSelectedCategories([]);
    setSavedWorkflowState(null);
    setLastSavedSnapshot(null);
    clearAutosave();
  }, []);

  const value: StudioContextType = useMemo(() => ({
    workflow,
    selectedCategories,
    setSelectedCategories,
    visibleCategories,
    categoryLoadStatus,
    setCategoryCatalog,
    savedWorkflow,
    addNode,
    addTriggerNode,
    updateNode,
    deleteNode,
    cloneNode,
    addEdge,
    deleteEdge,
    validateConnection,
    validateNodeId,
    exportWorkflow,
    clearWorkflow,
    importWorkflow,
    setSavedWorkflow,
    saveWorkflowToCluster,
    clearSavedWorkflow,
    loadWorkflow,
    isDirty,
    isEditingDetails,
    setIsEditingDetails,
  }), [
    workflow,
    selectedCategories,
    setSelectedCategories,
    visibleCategories,
    categoryLoadStatus,
    setCategoryCatalog,
    savedWorkflow,
    addNode,
    addTriggerNode,
    updateNode,
    deleteNode,
    cloneNode,
    addEdge,
    deleteEdge,
    validateConnection,
    validateNodeId,
    exportWorkflow,
    clearWorkflow,
    importWorkflow,
    setSavedWorkflow,
    saveWorkflowToCluster,
    clearSavedWorkflow,
    loadWorkflow,
    isDirty,
    isEditingDetails,
  ]);

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

// Hook to use Studio context
export function useStudioContext() {
  const context = useContext(StudioContext);
  if (context === undefined) {
    throw new Error('useStudioContext must be used within a StudioProvider');
  }
  return context;
}

// Helper: Detect circular dependencies (adapted from graphRunsApi)
function detectCircularDependencies(graph: { [nodeId: string]: GraphScenarioNode }): string[] {
  const errors: string[] = [];
  const visited = new Set<string>();
  const recursionStack = new Set<string>();

  const dfs = (nodeId: string, path: string[]): boolean => {
    if (!graph[nodeId]) {
      return false;
    }

    if (recursionStack.has(nodeId)) {
      const cycleStart = path.indexOf(nodeId);
      const cycle = [...path.slice(cycleStart), nodeId].join(' → ');
      errors.push(`Circular dependency detected: ${cycle}`);
      return true;
    }

    if (visited.has(nodeId)) {
      return false;
    }

    visited.add(nodeId);
    recursionStack.add(nodeId);
    path.push(nodeId);

    const node = graph[nodeId];
    if (node.depends_on) {
      dfs(node.depends_on, [...path]);
    }

    recursionStack.delete(nodeId);
    return false;
  };

  for (const nodeId of Object.keys(graph)) {
    if (!visited.has(nodeId)) {
      dfs(nodeId, []);
    }
  }

  return errors;
}
