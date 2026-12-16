/**
 * ManagedFileSelect - per-field dropdown for file inputs sourced from the
 * operator's managed-file store (the same files shown on the File Management
 * page, exposed via GET /files/available).
 *
 * Used for all `file`-typed scenario fields (e.g. ALERTS_PATH and
 * METRICS_PATH). The selected file is mounted at the field's `mount_path` by
 * the operator; this component only emits the fileId.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  Label,
  MenuToggle,
  MenuToggleElement,
  Select,
  SelectList,
  SelectOption,
  Tooltip,
} from '@patternfly/react-core';
import { operatorApi } from '../services/operatorApi';
import { displayedFileType } from '../utils/fileType';
import { useVisibleCategories } from '../hooks/useVisibleCategories';
import { CategoryStripe, CategoryTooltipContent } from './CategoryStripe';
import type { CategoryResponse, FileInfo } from '../types/api';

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
  /**
   * Shared category catalog, as loaded by the parent page. Supplies the
   * stripe colors for the options. When provided, the dropdown issues no
   * category request of its own, so a form with several file selectors
   * shares the parent's single request. Omit to self-fetch (default).
   */
  categories?: CategoryResponse[];
}

const DEFAULT_OPTION = '__default__';

/**
 * Entry point: use the parent's category catalog when it provides one so a
 * page with several selectors sends one category request (the parent's), not
 * one per selector. Without a catalog, a small wrapper self-fetches — the
 * hook lives there so it only runs when actually needed.
 */
export function ManagedFileSelect(props: ManagedFileSelectProps) {
  if (props.categories !== undefined) {
    return <ManagedFileSelectBase {...props} categories={props.categories} />;
  }
  return <ManagedFileSelectWithFetchedCategories {...props} />;
}

function ManagedFileSelectWithFetchedCategories(props: ManagedFileSelectProps) {
  const { categories } = useVisibleCategories();
  return <ManagedFileSelectBase {...props} categories={categories} />;
}

function ManagedFileSelectBase({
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
  categories: visibleCategories = [],
}: ManagedFileSelectProps) {
  const [fetchedFiles, setFetchedFiles] = useState<FileInfo[]>([]);
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  // Category definitions supply the stripe colors. Files only reference
  // categories by name, and names without a visible definition are dropped,
  // matching how the File Management table renders stripes (FilesTable).
  const categoriesByName = useMemo(
    () => new Map(visibleCategories.map((category) => [category.name, category])),
    [visibleCategories],
  );
  const categoriesForFile = (file: FileInfo): CategoryResponse[] =>
    (file.categories || [])
      .map((name) => categoriesByName.get(name))
      .filter((category): category is CategoryResponse => category !== undefined);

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
            const fileCategories = categoriesForFile(file);
            const typeLabel = displayedFileType(file);
            return (
              <SelectOption key={file.fileId} value={file.fileId} isDisabled={conflict}>
                {/* Relative so the stripe can sit on the option's left edge,
                    mirroring the File Management table rows. */}
                <div style={{ position: 'relative', paddingLeft: '0.75rem' }}>
                  {/* Not a focus target: keyboard users pick options with arrow
                      keys, and a focusable stripe here would add a tab stop
                      that cannot select the file. The stripe's built-in
                      position:fixed tooltip is disabled too (it is misplaced
                      inside the Select's popper container); a PatternFly
                      Tooltip portals to the body and shows the names on hover. */}
                  {fileCategories.length > 0 && (
                    <Tooltip
                      position="right"
                      content={<CategoryTooltipContent categories={fileCategories} />}
                    >
                      <CategoryStripe
                        categories={fileCategories}
                        isFocusable={false}
                        showTooltip={false}
                      />
                    </Tooltip>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong>{file.fileName}</strong>
                    {typeLabel && (
                      <Label isCompact color={typeLabel.color}>{typeLabel.text}</Label>
                    )}
                  </div>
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
