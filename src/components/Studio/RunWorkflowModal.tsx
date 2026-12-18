/**
 * RunWorkflowModal - Modal for selecting clusters and running the workflow
 *
 * Uses ClusterMultiSelector to let users choose target clusters,
 * then submits the workflow as a GraphRun.
 *
 * @example
 * ```tsx
 * <StudioProvider initialWorkflow={workflow}>
 *   <RunWorkflowModal
 *     isOpen={isRunWorkflowOpen}
 *     onClose={handleClose}
 *     onSuccess={handleSuccess}
 *     targetFetchState={targetFetch.state}
 *   />
 * </StudioProvider>
 * ```
 *
 * The workflow context supplies the graph and saved credential references;
 * `targetFetchState` must be `ready` with a target request UUID before submit.
 */

import { useState, useEffect, useRef } from 'react';
import {
  Modal,
  ModalVariant,
  Button,
  Alert,
  Spinner,
  Checkbox,
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  TextInput,
} from '@patternfly/react-core';
import { ClusterMultiSelector } from '../ClusterMultiSelector';
import { ResiliencyScoreModal } from '../ResiliencyScoreModal';
import { graphRunsApi, operatorApi } from '../../services';
import { useNotifications } from '../../hooks';
import type {
  SelectedCluster,
  CreateGraphRunRequest,
  Cluster,
  ResiliencyScoreConfig,
} from '../../types/api';
import { useStudioContext } from './StudioContext';
import { clearAutosave } from './studioAutosave';
import { useSignatureVerification } from '../../hooks/useSignatureVerification';
import { resolveAlertsMountPath } from '../../utils/resiliencyAlertsMountPath';

interface RunWorkflowModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  targetFetchState: {
    status: 'idle' | 'creating_target' | 'polling' | 'fetching_clusters' | 'ready' | 'error';
    uuid?: string;
    clusters?: { [operatorName: string]: Cluster[] };
    error?: string;
    attempts?: number;
  };
}

export function RunWorkflowModal({
  isOpen,
  onClose,
  onSuccess,
  targetFetchState,
}: RunWorkflowModalProps) {
  const {
    exportWorkflow,
    workflow,
    selectedCategories = [],
    visibleCategories = [],
    categoryLoadStatus = 'error',
  } = useStudioContext();
  const { showSuccess, showError } = useNotifications();
  const { enabled: signatureVerificationEnabled, error: signatureVerificationError, isLoading: signatureVerificationLoading } = useSignatureVerification();
  const [selectedClusters, setSelectedClusters] = useState<SelectedCluster[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Guards the async submission window. setIsSubmitting only re-renders after
  // the handler yields, so a ref is what actually blocks a second click.
  const submitInFlightRef = useRef(false);
  const [enableResiliencyScore, setEnableResiliencyScore] = useState(false);
  const [showResiliencyModal, setShowResiliencyModal] = useState(false);
  const [resiliencyConfig, setResiliencyConfig] = useState<ResiliencyScoreConfig | null>(null);
  const [maxRetries, setMaxRetries] = useState(3);
  const unsignedNodes = workflow.nodes.filter((node) => {
    // Trigger nodes use a fixed utility image; the operator verifies that image
    // at execution time, so Studio has no per-node signature status to display.
    if (node.nodeType === 'trigger' || node.config?.nodeType === 'trigger') return false;
    return node.status === 'configured' && node.config && node.config.signature_status !== 'signed';
  });

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedClusters([]);
      setEnableResiliencyScore(false);
      setShowResiliencyModal(false);
      setResiliencyConfig(null);
      setMaxRetries(3);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && workflow.resiliencyScoreConfig) {
      setEnableResiliencyScore(true);
      setResiliencyConfig(workflow.resiliencyScoreConfig);
    }
  }, [isOpen, workflow.resiliencyScoreConfig]);

  const handleCancel = () => {
    // Delete target request if exists
    if (targetFetchState.uuid) {
      operatorApi.deleteTargetRequest(targetFetchState.uuid).catch(() => {
        // Silently handle cleanup failures
      });
    }
    onClose();
  };

  const handleToggleCluster = (cluster: SelectedCluster) => {
    setSelectedClusters((prev) => {
      const exists = prev.some(
        (c) => c.operatorName === cluster.operatorName && c.clusterName === cluster.clusterName
      );

      if (exists) {
        return prev.filter(
          (c) => !(c.operatorName === cluster.operatorName && c.clusterName === cluster.clusterName)
        );
      } else {
        return [...prev, cluster];
      }
    });
  };

  const handleSubmit = async (providedConfig?: ResiliencyScoreConfig) => {
    if (targetFetchState.status !== 'ready' || !targetFetchState.uuid) {
      showError('Missing target request', 'Target request ID is not available');
      return;
    }
    const targetRequestId = targetFetchState.uuid;

    if (selectedClusters.length === 0) {
      showError('No clusters selected', 'Please select at least one cluster');
      return;
    }
    if (!Number.isInteger(maxRetries) || maxRetries < 0) {
      showError('Invalid retry count', 'Maximum retries must be a non-negative whole number');
      return;
    }

    // Use provided config or state config
    const configToUse = providedConfig || resiliencyConfig;

    // If resiliency score enabled but not configured, open modal
    if (enableResiliencyScore && !configToUse) {
      setShowResiliencyModal(true);
      return;
    }

    // Claim the submission slot before the first await. Resolving the resiliency
    // alerts mount path performs network requests, and the Run button stays
    // enabled until isSubmitting re-renders; without this guard a second click
    // during that window starts a concurrent submit and creates a duplicate
    // GraphRun. The flag is reset in finally, which covers every early return.
    if (submitInFlightRef.current) return;
    submitInFlightRef.current = true;
    setIsSubmitting(true);
    try {
      await submitGraphRun(configToUse, targetRequestId);
    } finally {
      submitInFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const submitGraphRun = async (configToUse: ResiliencyScoreConfig | null, targetRequestId: string) => {
    // Export workflow
    const exportResult = exportWorkflow();
    if ('error' in exportResult) {
      showError('Cannot run workflow', exportResult.error);
      return;
    }

    if (signatureVerificationLoading) {
      showError('Signature verification is still loading', 'Please wait and try again.');
      return;
    }

    if (signatureVerificationError || signatureVerificationEnabled === null) {
      showError('Cannot verify image signatures', signatureVerificationError || 'The signature verification setting is unavailable.');
      return;
    }

    if (signatureVerificationEnabled && unsignedNodes.length > 0) {
      showError(
        'Cannot run workflow',
        `Only signed images can run while signature verification is enabled: ${unsignedNodes.map((node) => node.config?.scenarioName || node.nodeId).join(', ')}.`,
      );
      return;
    }

    // Build targetClusters map: { operatorName: [clusterName1, clusterName2] }
    const targetClusters: { [operatorName: string]: string[] } = {};
    selectedClusters.forEach((cluster) => {
      if (!targetClusters[cluster.operatorName]) {
        targetClusters[cluster.operatorName] = [];
      }
      targetClusters[cluster.operatorName].push(cluster.clusterName);
    });

    // Apply resiliency score file mappings to graph nodes
    const graph = { ...exportResult.graph };
    const missingWorkspaceNode = Object.entries(graph).find(([, node]) => node.rollbackEnabled && !node.workspace?.name);
    if (missingWorkspaceNode) {
      showError('Cannot run workflow', `Rollback requires a workspace for node ${missingWorkspaceNode[0]}.`);
      return;
    }
    // Resolve where the alerts file must be mounted before mutating the graph.
    // The workflow-level alerts path supersedes per-node ALERTS_PATH selections.
    let resiliencyMountPath: string | null = null;
    if (configToUse) {
      const resolution = await resolveAlertsMountPath(workflow.nodes);
      if ('error' in resolution) {
        showError('Cannot run workflow', resolution.error);
        return;
      }
      resiliencyMountPath = resolution.mountPath;
    }

    if (configToUse && resiliencyMountPath) {
      const mountPath = resiliencyMountPath;
      Object.keys(graph).forEach((nodeId) => {
        const node = graph[nodeId];

        // Determine fileId for this node
        let fileId: string | undefined;
        if (configToUse.fileId) {
          // Same file for all nodes
          fileId = configToUse.fileId;
        } else if (configToUse.perNodeFiles && configToUse.perNodeFiles[nodeId]) {
          // Per-node file selection
          fileId = configToUse.perNodeFiles[nodeId];
        }

        // Add to volumes if fileId exists
        if (fileId) {
          graph[nodeId] = {
            ...node,
            volumes: {
              ...(node.volumes || {}),
              [fileId]: mountPath,
            },
          };
        }
      });
    }

    const categories = selectedCategories.length > 0
      ? (categoryLoadStatus === 'ready'
        ? selectedCategories.filter((name) => visibleCategories.some((category) => category.name === name))
        : selectedCategories)
      : undefined;

    const request: CreateGraphRunRequest = {
      graph,
      targetRequestId,
      targetClusters,
      cloudCredentialRef: workflow.cloudCredentialRef,
      maxRetries,
      categories,
    };

    try {
      // Build headers for resiliency score
      const headers: Record<string, string> = {};
      if (configToUse && resiliencyMountPath) {
        headers['X-Resiliency-Score'] = 'true';
        headers['X-Resiliency-Baseline'] = configToUse.baseline.toString();
        headers['X-Resiliency-Mount-Path'] = resiliencyMountPath;
      }

      const graphRun = await graphRunsApi.createGraphRun(request, headers);
      showSuccess('Workflow started', `GraphRun ${graphRun.name} created successfully`);
      // Clear autosave since workflow was successfully submitted
      clearAutosave();
      onSuccess();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create GraphRun';
      showError('Failed to run workflow', errorMessage);
    }
  };

  const handleResiliencyConfigConfirm = (config: ResiliencyScoreConfig) => {
    setResiliencyConfig(config);
    setShowResiliencyModal(false);
    // Automatically proceed with submission, passing config directly to avoid race condition
    handleSubmit(config);
  };

  // Render loading state
  if (targetFetchState.status === 'creating_target') {
    return (
      <Modal
        variant={ModalVariant.medium}
        isOpen={isOpen}
        onClose={handleCancel}
        showClose={false}
        aria-label="Creating target request"
      >
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <Spinner size="lg" />
          <p style={{ marginTop: '1rem' }}>Creating target request...</p>
        </div>
        <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
          <Button variant="secondary" onClick={handleCancel} size="lg">
            Cancel
          </Button>
        </div>
      </Modal>
    );
  }

  if (targetFetchState.status === 'polling') {
    return (
      <Modal
        variant={ModalVariant.medium}
        isOpen={isOpen}
        onClose={handleCancel}
        showClose={false}
        aria-label="Polling target status"
      >
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <Spinner size="lg" />
          <p style={{ marginTop: '1rem' }}>
            Polling target status... (attempt {targetFetchState.attempts || 0})
          </p>
        </div>
        <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
          <Button variant="secondary" onClick={handleCancel} size="lg">
            Cancel
          </Button>
        </div>
      </Modal>
    );
  }

  if (targetFetchState.status === 'fetching_clusters') {
    return (
      <Modal
        variant={ModalVariant.medium}
        isOpen={isOpen}
        onClose={handleCancel}
        showClose={false}
        aria-label="Loading clusters"
      >
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <Spinner size="lg" />
          <p style={{ marginTop: '1rem' }}>Loading clusters...</p>
        </div>
        <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
          <Button variant="secondary" onClick={handleCancel} size="lg">
            Cancel
          </Button>
        </div>
      </Modal>
    );
  }

  if (targetFetchState.status === 'error') {
    return (
      <Modal
        variant={ModalVariant.medium}
        isOpen={isOpen}
        onClose={handleCancel}
        showClose={false}
        aria-label="Error loading clusters"
      >
        <Alert variant="danger" isInline title="Error">
          {targetFetchState.error}
        </Alert>
        <div style={{ marginTop: '1.5rem' }}>
          <Button variant="primary" onClick={handleCancel}>
            Close
          </Button>
        </div>
      </Modal>
    );
  }

  // Render cluster selector when ready
  return (
    <Modal
      variant={ModalVariant.medium}
      isOpen={isOpen}
      onClose={onClose}
      showClose={false}
      aria-label="Select clusters to run workflow"
    >
      {targetFetchState.status === 'ready' && targetFetchState.clusters && (
        <>
          <ClusterMultiSelector
            clusters={targetFetchState.clusters}
            selectedClusters={selectedClusters}
            onToggle={handleToggleCluster}
            onProceed={handleSubmit}
            onCancel={onClose}
            showActions={false}
          />

          {/* Resiliency Score option */}
          <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: 'var(--pf-v5-global--BackgroundColor--200)', borderRadius: '4px' }}>
            <Checkbox
              id="enable-resiliency-score"
              label="Calculate Resiliency Score"
              description="Enable resiliency score calculation for this workflow execution"
              isChecked={enableResiliencyScore}
              onChange={(_event, checked) => {
                setEnableResiliencyScore(checked);
                if (!checked) {
                  // Clear config when disabled
                  setResiliencyConfig(null);
                }
              }}
            />
            {enableResiliencyScore && resiliencyConfig && (
              <Alert
                variant="info"
                isInline
                isPlain
                title={`Baseline: ${resiliencyConfig.baseline}. The alerts file mounts at the scenario's ALERTS_PATH location.`}
                style={{ marginTop: '0.5rem' }}
              />
            )}
          </div>

          {/* Custom actions aligned left */}
          <div style={{ marginTop: '1.5rem' }}>
            <FormGroup label="Maximum retries" fieldId="workflow-max-retries" isRequired>
              <TextInput
                id="workflow-max-retries"
                type="number"
                min={0}
                step={1}
                value={maxRetries}
                onChange={(_event, value) => setMaxRetries(Math.max(0, Number(value) || 0))}
                isDisabled={isSubmitting}
              />
              <FormHelperText>
                <HelperText>
                  <HelperTextItem>Retries after the initial attempt. Nodes with rollback enabled always use 0 retries.</HelperTextItem>
                </HelperText>
              </FormHelperText>
            </FormGroup>
          </div>

          <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
            <Button
              variant="primary"
              onClick={() => handleSubmit()}
              isDisabled={selectedClusters.length === 0 || isSubmitting || signatureVerificationLoading || !!signatureVerificationError || (signatureVerificationEnabled === true && unsignedNodes.length > 0)}
              isLoading={isSubmitting}
              size="lg"
            >
              {isSubmitting ? 'Running...' : `Run Workflow${selectedClusters.length > 0 ? ` on ${selectedClusters.length} cluster${selectedClusters.length === 1 ? '' : 's'}` : ''}`}
            </Button>
            <Button variant="secondary" onClick={handleCancel} isDisabled={isSubmitting} size="lg">
              Cancel
            </Button>
          </div>
          {signatureVerificationEnabled === false && unsignedNodes.length > 0 && (
            <Alert
              variant="warning"
              isInline
              title="Image signature verification override is active"
              style={{ marginTop: '1rem' }}
            >
              {unsignedNodes.map((node) => (
                <div key={node.nodeId}>
                  {node.config?.scenarioName || node.nodeId}: image is not signed and will run because verification is overridden.
                </div>
              ))}
            </Alert>
          )}
          {signatureVerificationEnabled === true && unsignedNodes.length > 0 && (
            <Alert
              variant="danger"
              isInline
              title="Workflow cannot run with unsigned images"
              style={{ marginTop: '1rem' }}
            >
              {unsignedNodes.map((node) => (
                <div key={node.nodeId}>
                  {node.config?.scenarioName || node.nodeId}: select a signed image before running.
                </div>
              ))}
            </Alert>
          )}
        </>
      )}

      {/* Resiliency Score Configuration Modal */}
      <ResiliencyScoreModal
        isOpen={showResiliencyModal}
        nodeIds={workflow.nodes.map(n => n.nodeId)}
        onClose={() => setShowResiliencyModal(false)}
        onConfirm={handleResiliencyConfigConfirm}
      />
    </Modal>
  );
}
