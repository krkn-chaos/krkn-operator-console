/**
 * ManagedFileSelect - per-field dropdown for file inputs sourced from the
 * operator's managed-file store (the same files shown on the File Management
 * page, exposed via GET /files/available).
 *
 * Used for all `file`-typed scenario fields (e.g. ALERTS_PATH and
 * METRICS_PATH). The selected file is mounted at the field's `mount_path` by
 * the operator; this component only emits the fileId.
 */

import { useEffect, useState } from 'react';
import {
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  MenuToggle,
  MenuToggleElement,
  Select,
  SelectList,
  SelectOption,
} from '@patternfly/react-core';
import { operatorApi } from '../services/operatorApi';
import type { FileInfo } from '../types/api';

interface ManagedFileSelectProps {
  id: string;
  label: string;
  isRequired?: boolean;
  description?: string;
  /** Schema default in-container path, used by the "Use default" option. */
  defaultPath?: string;
  /** Absolute container path the operator will mount the selected file at. */
  mountPath?: string;
  /** Currently selected fileId (undefined means "use default"). */
  value?: string;
  /**
   * Emits the selected fileId, or undefined for "Use default" so consumers
   * fall back to the schema default instead of storing an empty string.
   */
  onChange: (fileId: string | undefined) => void;
  isDisabled?: boolean;
  /**
   * Shared file catalog. When provided, the dropdown renders this list
   * instead of fetching its own, so the list the user picks from is the
   * list submission validates against. Omit to self-fetch (default).
   */
  availableFiles?: FileInfo[];
  /** Shared-catalog loading state; only used when availableFiles is provided. */
  loading?: boolean;
  /** Shared-catalog error; only used when availableFiles is provided. */
  error?: string | null;
  /**
   * Mount paths already taken by OTHER fields, keyed by fileId. A file
   * already mounted at a different path cannot be selected here: the graph
   * mounts one file at exactly one path, so a second mount would silently
   * overwrite the first. Options in conflict render disabled with the
   * reason. Same-path reuse stays selectable (harmless dedupe).
   */
  takenMounts?: { [fileId: string]: string };
}

const DEFAULT_OPTION = '__default__';

export function ManagedFileSelect({
  id,
  label,
  isRequired,
  description,
  defaultPath,
  mountPath,
  value,
  onChange,
  isDisabled,
  availableFiles: sharedFiles,
  loading: sharedLoading,
  error: sharedError,
  takenMounts,
}: ManagedFileSelectProps) {
  const [fetchedFiles, setFetchedFiles] = useState<FileInfo[]>([]);
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  // A shared catalog wins when provided; otherwise fetch our own.
  const hasSharedCatalog = sharedFiles !== undefined;
  const availableFiles = hasSharedCatalog ? sharedFiles : fetchedFiles;
  const loading = hasSharedCatalog ? Boolean(sharedLoading) : fetching;
  const error = hasSharedCatalog ? (sharedError ?? null) : fetchError;

  useEffect(() => {
    if (hasSharedCatalog) return;
    let cancelled = false;

    async function loadFiles() {
      setFetching(true);
      setFetchError(null);
      try {
        const response = await operatorApi.getAvailableFiles();
        if (!cancelled) {
          setFetchedFiles(response.files || []);
        }
      } catch (err) {
        if (!cancelled) {
          setFetchError(err instanceof Error ? err.message : 'Failed to load managed files');
        }
      } finally {
        if (!cancelled) {
          setFetching(false);
        }
      }
    }

    loadFiles();
    return () => {
      cancelled = true;
    };
  }, [hasSharedCatalog]);

  // Only treat a value as a selection when it matches a real fileId. Form
  // state may temporarily hold the schema default path (e.g. config/alerts.yaml).
  const selectedFileId =
    typeof value === 'string' && availableFiles.some((file) => file.fileId === value)
      ? value
      : '';
  const selectedFile = availableFiles.find((file) => file.fileId === selectedFileId);

  const toggleLabel = selectedFile?.fileName
    ?? (loading
      ? 'Loading files...'
      : defaultPath
        ? `Use default (${defaultPath})`
        : availableFiles.length === 0
          ? 'No managed files available'
          : 'Use default');

  return (
    <FormGroup label={label} isRequired={isRequired} fieldId={id}>
      <Select
        id={id}
        isOpen={isOpen}
        selected={selectedFileId || DEFAULT_OPTION}
        onSelect={(_event, selection) => {
          // "Use default" emits undefined so consumers fall back to the
          // schema default instead of storing (and submitting) an empty path.
          onChange(selection === DEFAULT_OPTION ? undefined : String(selection ?? ''));
          setIsOpen(false);
        }}
        onOpenChange={(open) => setIsOpen(open)}
        toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
          <MenuToggle
            ref={toggleRef}
            onClick={() => setIsOpen(!isOpen)}
            isExpanded={isOpen}
            isDisabled={isDisabled || loading}
            style={{ width: '100%' }}
          >
            {toggleLabel}
          </MenuToggle>
        )}
      >
        <SelectList>
          <SelectOption value={DEFAULT_OPTION}>
            {defaultPath ? `Use default (${defaultPath})` : 'Use default'}
          </SelectOption>
          {availableFiles.map((file) => {
            // A file already mounted by another field at a DIFFERENT path
            // cannot be selected here: the graph's volumes map is keyed by
            // fileId, so this selection would silently overwrite that mount.
            const takenAt = takenMounts?.[file.fileId];
            const conflict = takenAt !== undefined && takenAt !== mountPath;
            return (
              <SelectOption key={file.fileId} value={file.fileId} isDisabled={conflict}>
                <div>
                  <strong>{file.fileName}</strong>
                  {conflict ? (
                    <div style={{ fontSize: '0.875rem', color: 'var(--pf-v5-global--Color--200)' }}>
                      Mounted at {takenAt} for another field — one file can be mounted at only one path per node
                    </div>
                  ) : file.description ? (
                    <div style={{ fontSize: '0.875rem', color: 'var(--pf-v5-global--Color--200)' }}>
                      {file.description}
                    </div>
                  ) : null}
                </div>
              </SelectOption>
            );
          })}
        </SelectList>
      </Select>

      {description && (
        <FormHelperText>
          <HelperText>
            <HelperTextItem>{description}</HelperTextItem>
          </HelperText>
        </FormHelperText>
      )}
      {mountPath && (
        <FormHelperText>
          <HelperText>
            <HelperTextItem>
              Selected files are mounted at <code>{mountPath}</code>
            </HelperTextItem>
          </HelperText>
        </FormHelperText>
      )}
      {error && (
        <FormHelperText>
          <HelperText>
            <HelperTextItem variant="error">{error}</HelperTextItem>
          </HelperText>
        </FormHelperText>
      )}
    </FormGroup>
  );
}
