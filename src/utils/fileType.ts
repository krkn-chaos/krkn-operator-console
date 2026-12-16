/**
 * File type helpers.
 *
 * The operator stores a file type as a Kubernetes label, normalizing it to
 * lowercase, replacing unsupported characters with dashes, and limiting it to
 * 63 characters. The console applies the same normalization before sending so
 * the value the user sees is the value that gets stored.
 */
import type { FileInfo } from '../types/api';

const FILE_TYPE_MAX_LENGTH = 63;

/** Normalize a file type the way the operator does before storing it. */
export function normalizeFileType(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')
    .slice(0, FILE_TYPE_MAX_LENGTH)
    .replace(/[^a-z0-9]+$/, '');
}

/** An empty type means "untyped" and is valid; anything else must keep a letter or number. */
export function isValidFileType(value: string): boolean {
  if (!value.trim()) return true;
  return normalizeFileType(value).length > 0;
}

/** Label colors for types derived from a file's purpose (user types are cyan). */
export type FileTypeLabelColor = 'cyan' | 'purple' | 'green';

/**
 * Purpose-derived types for files that have no user-entered type, so every
 * purposeful file shows a type in the File Management table and the managed
 * file dropdown. Lowercase to match how user types are normalized.
 */
const PURPOSE_TYPE_LABELS: Record<string, { text: string; color: FileTypeLabelColor }> = {
  'workflow-template': { text: 'workflow', color: 'purple' },
  'resiliency-score': { text: 'resiliency', color: 'green' },
};

export interface DisplayedFileType {
  text: string;
  color: FileTypeLabelColor;
}

/**
 * The file type shown to users in lists and dropdowns. A user-entered type
 * wins; without one, workflow templates and resiliency files fall back to
 * their structural purpose so the same badge appears everywhere a file is
 * listed (previously the purpose badge lived next to the name in the file
 * table only, leaving the type column and dropdowns blank).
 */
export function displayedFileType(
  file: Pick<FileInfo, 'fileType' | 'filePurpose'>,
): DisplayedFileType | undefined {
  if (file.fileType) return { text: file.fileType, color: 'cyan' };
  if (file.filePurpose) return PURPOSE_TYPE_LABELS[file.filePurpose];
  return undefined;
}
