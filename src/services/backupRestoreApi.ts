import { BaseApiClient } from '../utils/apiClient';
import { config } from '../config';

const API_BASE = config.apiBaseUrl;

export interface RestoreResponse {
  jobId: string;
  status: string;
  startedAt?: string;
  message?: string;
}

export interface BackupDownloadResponse {
  downloadUrl?: string;
  filename?: string;
  remoteUrl?: string;
  storage?: BackupStorage;
}

export type BackupStorage = 'local' | 'local-fallback' | 'remote';

export interface BackupStorageStatus {
  configured: boolean;
  type?: string;
  bucket?: string;
  region?: string;
  error?: string;
}

export interface BackupDownloadOptions {
  /** Bypass operator-configured remote storage for this request. */
  preferLocal?: boolean;
  /** Return the archive locally when configured S3 upload fails. */
  allowLocalFallback?: boolean;
}

export interface BackupDownloadResult {
  storage: BackupStorage;
}

class BackupRestoreApi extends BaseApiClient {
  constructor() {
    super(API_BASE);
  }

  /**
   * Creates a backup and triggers a browser file download.
   * POST /backup returns a binary tar.gz (or tar.gz.enc) when remote storage
   * is disabled, or a short-lived presigned download URL when S3 is enabled.
   * An optional HTTPS upload URL stores the archive remotely without a browser
   * download; the operator must explicitly allowlist its host.
   * Local-only and local-fallback behavior can be selected per request with
   * BackupDownloadOptions. The result identifies whether the archive was
   * stored remotely, downloaded locally, or returned through fallback.
   * Plaintext output is only enabled with an explicit opt-out.
   *
   * @example
   * // Encrypted backup
   * await backupRestoreApi.downloadBackup('my-secret-passphrase');
   *
   * // Explicit plaintext opt-out
   * await backupRestoreApi.downloadBackup(undefined, true);
   */
  async downloadBackup(
    passphrase?: string,
    allowUnencrypted = false,
    uploadUrl?: string,
    options: BackupDownloadOptions = {},
  ): Promise<BackupDownloadResult> {
    const headers: Record<string, string> = {
      Accept: 'application/json, application/gzip, application/octet-stream',
    };
    if (passphrase) {
      headers['X-Backup-Passphrase'] = btoa(new TextEncoder().encode(passphrase).reduce((s, b) => s + String.fromCharCode(b), ''));
    }
    if (allowUnencrypted) {
      headers['X-Backup-Allow-Unencrypted'] = 'true';
    }
    if (options.preferLocal) {
      headers['X-Backup-Prefer-Local'] = 'true';
    }
    if (options.allowLocalFallback) {
      headers['X-Backup-Allow-Local-Fallback'] = 'true';
    }
    if (uploadUrl?.trim()) {
      if (!isSafeUploadUrl(uploadUrl)) {
        throw new Error('Backup upload URL must be an HTTPS URL without embedded credentials or fragments');
      }
      headers['X-Backup-Upload-URL'] = uploadUrl.trim();
    }
    const response = await this.fetch('/backup', { method: 'POST', headers });

    if (!response.ok) {
      let message = `HTTP ${response.status}: ${response.statusText}`;
      try {
        const error = await response.json();
        if (error.message) message = error.message;
      } catch { /* use default message */ }
      throw new Error(message);
    }

    const contentType = response.headers.get('Content-Type') || '';
    let url: string;
    let revokeUrl = false;
    let storage: BackupStorage = 'local';
    let filename = passphrase ? 'krkn-backup.tar.gz.enc' : 'krkn-backup.tar.gz';

    if (contentType.includes('application/json')) {
      const result = (await response.json()) as Partial<BackupDownloadResponse>;
      if (result.remoteUrl && !result.downloadUrl && !options.preferLocal) {
        return { storage: result.storage || 'remote' };
      }
      if (!result.downloadUrl || !isSafeDownloadUrl(result.downloadUrl)) {
        throw new Error('Backup response did not contain a valid download URL');
      }
      // Navigate the download anchor directly to the presigned URL. Fetching
      // the object first would require bucket CORS configuration; S3's signed
      // Content-Disposition header supplies the download filename.
      const responseFilename = result.filename || filename;
      filename = normalizeArchiveFilename(responseFilename, isEncryptedArchive(responseFilename, Boolean(passphrase)));
      url = result.downloadUrl;
      storage = result.storage || 'remote';
    } else {
      if (uploadUrl?.trim()) {
        throw new Error('Remote backup upload is not supported by the operator');
      }
      const disposition = response.headers.get('Content-Disposition');
      const responseFilename = disposition?.match(/filename="(.+)"/)?.[1] || filename;
      const encryptionMarker = response.headers.get('X-Backup-Encrypted')?.trim().toLowerCase();
      if (encryptionMarker !== 'true' && encryptionMarker !== 'false') {
        throw new Error('Operator did not declare whether the backup is encrypted');
      }
      const encrypted = encryptionMarker === 'true';
      if (passphrase && !encrypted) {
        throw new Error('Operator returned an unencrypted backup when encryption was requested');
      }
      if (allowUnencrypted && encrypted) {
        throw new Error('Operator returned an encrypted backup for an explicit plaintext request');
      }
      const blob = await response.blob();
      filename = normalizeArchiveFilename(responseFilename, encrypted);
      url = URL.createObjectURL(blob);
      revokeUrl = true;
    }

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.referrerPolicy = 'no-referrer';
    if (!revokeUrl) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (revokeUrl) {
      URL.revokeObjectURL(url);
    }
    if (storage === 'local') {
      const storageHeader = response.headers.get('X-Backup-Storage');
      storage = storageHeader === 'local-fallback' ? 'local-fallback' : 'local';
    }
    return { storage };
  }

  /**
   * Uploads a backup archive and starts an async restore.
   * POST /restore with multipart/form-data, field name "backup".
   * Encrypted archives require the passphrase. Plaintext archives require an
   * explicit opt-out.
   *
   * @example
   * // Encrypted restore
   * const resp = await backupRestoreApi.uploadRestore(encFile, 'my-secret-passphrase');
   * console.log(resp.jobId, resp.status);
   *
   * // Explicit plaintext opt-out
   * const resp = await backupRestoreApi.uploadRestore(file, undefined, true);
   */
  async uploadRestore(file: File, passphrase?: string, allowUnencrypted = false): Promise<RestoreResponse> {
    const formData = new FormData();
    formData.append('backup', file);

    const headers: Record<string, string> = {};
    if (passphrase) {
      headers['X-Backup-Passphrase'] = btoa(new TextEncoder().encode(passphrase).reduce((s, b) => s + String.fromCharCode(b), ''));
    }
    if (allowUnencrypted) {
      headers['X-Backup-Allow-Unencrypted'] = 'true';
    }

    const response = await this.fetch('/restore', {
      method: 'POST',
      body: formData,
      headers,
    });

    if (!response.ok) {
      let message = `HTTP ${response.status}: ${response.statusText}`;
      try {
        const error = await response.json();
        if (error.message) message = error.message;
      } catch { /* use default message */ }
      throw new Error(message);
    }

    return response.json();
  }

  /**
   * Starts an async restore from an HTTPS URL or an operator-configured S3 URI.
   * The operator downloads the archive, so S3 credentials stay out of the browser.
   * @example
   * // Restore from HTTPS URL
   * const response = await backupRestoreApi.restoreFromURL('https://storage.example.com/backup.tar.gz');
   * console.log(response.jobId, response.status); // 'restore-abc123', 'in_progress'
   *
   * // Restore encrypted archive from S3
   * const response = await backupRestoreApi.restoreFromURL('s3://my-bucket/backup.tar.gz.enc', 'my-passphrase');
   */
  async restoreFromURL(source: string, passphrase?: string, allowUnencrypted = false): Promise<RestoreResponse> {
    const trimmedSource = source.trim();
    if (!trimmedSource) {
      throw new Error('A backup URL or S3 URI is required');
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (passphrase) {
      headers['X-Backup-Passphrase'] = btoa(new TextEncoder().encode(passphrase).reduce((s, b) => s + String.fromCharCode(b), ''));
    }
    if (allowUnencrypted) {
      headers['X-Backup-Allow-Unencrypted'] = 'true';
    }

    const response = await this.fetch('/restore/url', {
      method: 'POST',
      headers,
      body: JSON.stringify({ url: trimmedSource }),
    });

    if (!response.ok) {
      let message = `HTTP ${response.status}: ${response.statusText}`;
      try {
        const error = await response.json();
        if (error.message) message = error.message;
      } catch { /* use default message */ }
      throw new Error(message);
    }

    return response.json();
  }

  /**
   * Reports whether remote backup storage (e.g. S3) is configured on the operator.
   * GET /backup/storage
   */
  async getBackupStorage(): Promise<BackupStorageStatus> {
    return this.fetchJson<BackupStorageStatus>('/backup/storage');
  }

  /**
   * Polls the status of an async restore job.
   * GET /restore/{jobId}
   */
  async getRestoreStatus(jobId: string): Promise<RestoreResponse> {
    return this.fetchJson<RestoreResponse>(`/restore/${encodeURIComponent(jobId)}`);
  }
}

function isSafeDownloadUrl(value: string): boolean {
  try {
    const url = new URL(value, window.location.href);
    return url.protocol === 'https:' || url.origin === window.location.origin;
  } catch {
    return false;
  }
}

function isSafeUploadUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password && !url.hash;
  } catch {
    return false;
  }
}

function isEncryptedArchive(filename: string, fallback: boolean): boolean {
  return fallback || filename.toLowerCase().split(/[?#]/, 1)[0].endsWith('.tar.gz.enc');
}

function normalizeArchiveFilename(filename: string, encrypted: boolean): string {
  const basename = filename.split(/[?#]/, 1)[0].split(/[\\/]/).pop() || 'krkn-backup';
  const stem = basename.replace(/\.(?:tar\.gz(?:\.enc)?|tar|gz|enc)$/i, '') || 'krkn-backup';
  return `${stem}${encrypted ? '.tar.gz.enc' : '.tar.gz'}`;
}

export const backupRestoreApi = new BackupRestoreApi();
