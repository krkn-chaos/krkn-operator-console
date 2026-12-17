/**
 * ManagedFileField - shared renderer for `file`-typed scenario fields.
 *
 * Wraps ManagedFileSelect with the standard field wiring so
 * DynamicFormBuilder and DynamicFormBuilderWithTracking render identical
 * dropdowns, and blocks fields the operator cannot mount a selection for
 * (no schema mount_path) with an actionable message instead of accepting a
 * selection that would be silently unusable at run time.
 */

import { Alert, FormGroup } from '@patternfly/react-core';
import { ManagedFileSelect } from './ManagedFileSelect';
import type { CategoryResponse, FileInfo, ScenarioField } from '../types/api';

/** A file catalog shared between the dropdown and the submitting parent. */
export interface SharedFileCatalog {
  files: FileInfo[];
  loading: boolean;
  error: string | null;
}

interface ManagedFileFieldProps {
  field: ScenarioField;
  value: unknown;
  onChange: (variable: string, value: string | undefined) => void;
  isDisabled?: boolean;
  /** Share the parent's catalog so selection and submission see one list. */
  sharedFiles?: SharedFileCatalog;
  /**
   * Share the parent's category catalog so every file selector on a page
   * reuses one request instead of fetching its own. Omit to self-fetch.
   */
  categories?: CategoryResponse[];
  /**
   * Mount paths already taken by other fields, keyed by fileId, so a file
   * already mounted at a different path cannot be selected again (the graph
   * mounts one file at exactly one path). See ManagedFileSelect.takenMounts.
   */
  takenMounts?: { [fileId: string]: string };
}

export function ManagedFileField({ field, value, onChange, isDisabled, sharedFiles, categories, takenMounts }: ManagedFileFieldProps) {
  if (!field.mount_path) {
    return (
      <FormGroup key={field.variable} label={field.short_description} fieldId={field.variable}>
        <Alert variant="warning" title="Managed files cannot be used for this field" isInline>
          The scenario schema defines no mount path for {field.variable}, so a managed file
          cannot be mounted for it. Contact the scenario author or enter a path manually if
          the field allows it.
        </Alert>
      </FormGroup>
    );
  }

  return (
    <ManagedFileSelect
      key={field.variable}
      id={field.variable}
      label={field.short_description}
      isRequired={field.required}
      description={field.description}
      defaultPath={field.default}
      mountPath={field.mount_path}
      value={typeof value === 'string' ? value : undefined}
      onChange={(fileId) => onChange(field.variable, fileId)}
      isDisabled={isDisabled}
      availableFiles={sharedFiles?.files}
      loading={sharedFiles?.loading}
      error={sharedFiles?.error}
      categories={categories}
      takenMounts={takenMounts}
    />
  );
}
