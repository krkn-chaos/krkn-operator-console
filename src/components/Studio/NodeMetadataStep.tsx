/**
 * NodeMetadataStep - Node metadata configuration for wizard
 *
 * Allows configuration of:
 * - Node ID (required, validated)
 * - Resiliency weight
 * - Workspace and rollback
 */

import { useEffect, useState } from 'react';
import {
  Form,
  FormGroup,
  TextInput,
  FormHelperText,
  HelperText,
  HelperTextItem,
  Alert,
  Switch,
  Button,
} from '@patternfly/react-core';
import { ExclamationCircleIcon } from '@patternfly/react-icons';
import { FiX } from 'react-icons/fi';
import { WorkspaceSelector } from '../WorkspaceSelector';
import { RollbackWorkspaceWarning } from '../RollbackWorkspaceWarning';
import { operatorApi } from '../../services/operatorApi';
import type { WorkspaceSelection } from '../../types/api';

interface NodeMetadataStepProps {
  nodeId: string;
  onNodeIdChange: (nodeId: string) => void;
  nodeIdError?: string;
  currentNodeId?: string; // Current node ID (for validation exclusion)
  workspace?: WorkspaceSelection;
  rollbackEnabled?: boolean;
  onRollbackEnabledChange?: (enabled: boolean) => void;
  onWorkspaceChange?: (workspace?: WorkspaceSelection) => void;
  resiliencyWeight: number;
  onResiliencyWeightChange: (weight: number) => void;
  /** Existing fileId-to-mountPath mappings saved on the node. */
  volumes?: { [fileId: string]: string };
  onVolumesChange?: (volumes: { [fileId: string]: string }) => void;
}

export function NodeMetadataStep({
  nodeId,
  onNodeIdChange,
  nodeIdError,
  workspace,
  onWorkspaceChange,
  rollbackEnabled = false,
  onRollbackEnabledChange,
  resiliencyWeight,
  onResiliencyWeightChange,
  volumes,
  onVolumesChange,
}: NodeMetadataStepProps) {
  const validated = nodeIdError ? 'error' : nodeId ? 'success' : 'default';
  const volumeEntries = Object.entries(volumes || {});

  // Best-effort file names for existing mounts; the raw fileId shows when the
  // catalog cannot be loaded.
  const [fileNames, setFileNames] = useState<Record<string, string>>({});
  useEffect(() => {
    if (volumeEntries.length === 0) return;
    let cancelled = false;
    operatorApi.getAvailableFiles().then((response) => {
      if (cancelled) return;
      const names: Record<string, string> = {};
      for (const file of response.files || []) {
        names[file.fileId] = file.fileName;
      }
      setFileNames(names);
    }).catch(() => {
      // Names are cosmetic; the editor still shows fileIds.
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [volumes]);

  return (
    <Form>
      <Alert
        variant="info"
        isInline
        title="Node Identifier"
        style={{ marginBottom: '1rem' }}
      >
        The node ID is used as the key in the graph JSON export and must be unique across the workflow.
      </Alert>

      <FormGroup label="Node ID" isRequired>
        <TextInput
          value={nodeId}
          onChange={(_event, value) => onNodeIdChange(value)}
          validated={validated}
          aria-label="Node ID"
          placeholder="e.g., pod-delete-1"
        />
        {nodeIdError ? (
          <FormHelperText>
            <HelperText>
              <HelperTextItem variant="error" icon={<ExclamationCircleIcon />}>
                {nodeIdError}
              </HelperTextItem>
            </HelperText>
          </FormHelperText>
        ) : (
          <FormHelperText>
            <HelperText>
              <HelperTextItem>
                Must be 5-25 characters: lowercase letters, numbers, and hyphens only (e.g., "pod-delete-1")
              </HelperTextItem>
            </HelperText>
          </FormHelperText>
        )}
      </FormGroup>

      <FormGroup label="Resiliency Weight" isRequired>
        <TextInput
          type="number"
          min={0.000001}
          step={0.1}
          value={Number.isNaN(resiliencyWeight) ? '' : resiliencyWeight}
          onChange={(_event, value) => onResiliencyWeightChange(Number(value))}
          validated={Number.isFinite(resiliencyWeight) && resiliencyWeight > 0 ? 'success' : 'error'}
          aria-label="Resiliency weight"
        />
        <FormHelperText>
          <HelperText>
            <HelperTextItem>Positive multiplier used when calculating the graph resiliency score.</HelperTextItem>
          </HelperText>
        </FormHelperText>
      </FormGroup>

      <div style={{ marginTop: '1.5rem', marginBottom: '1rem' }}>
        <Switch id="node-rollback-enabled" label="Enable rollback" isChecked={rollbackEnabled} onChange={(_event, checked) => onRollbackEnabledChange?.(checked)} />
        <WorkspaceSelector id="node-workspace" value={workspace} onChange={(selected) => onWorkspaceChange?.(selected)} />
        <RollbackWorkspaceWarning rollbackEnabled={rollbackEnabled} workspace={workspace} />
        {rollbackEnabled && (
          <Alert variant="info" title="Why retries are disabled" isInline>
            A retry can change the cluster again and leave another set of rollback files. With rollback enabled, each target runs once so rollback uses the files from a single attempt.
          </Alert>
        )}
      </div>

      {volumeEntries.length > 0 && (
        <div style={{ marginTop: '1.5rem', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
            Volume Mounts
          </div>
          <div style={{ marginBottom: '0.75rem', fontSize: '0.875rem', color: 'var(--pf-v5-global--Color--200)' }}>
            Files mounted for this node. Mounts from managed-file fields follow the scenario
            selections; entries saved on this node can be corrected or removed here.
          </div>
          {volumeEntries.map(([fileId, mountPath]) => (
            <div
              key={fileId}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}
            >
              <span
                style={{ minWidth: '14rem', fontSize: '0.875rem', wordBreak: 'break-all' }}
                title={fileId}
              >
                {fileNames[fileId] ?? fileId}
              </span>
              <TextInput
                aria-label={`Mount path for ${fileNames[fileId] ?? fileId}`}
                value={mountPath}
                onChange={(_event, value) => onVolumesChange?.({ ...volumes, [fileId]: value })}
              />
              <Button
                variant="plain"
                aria-label={`Remove ${fileNames[fileId] ?? fileId}`}
                onClick={() => {
                  const next = { ...volumes };
                  delete next[fileId];
                  onVolumesChange?.(next);
                }}
                icon={<FiX />}
              />
            </div>
          ))}
        </div>
      )}
    </Form>
  );
}
