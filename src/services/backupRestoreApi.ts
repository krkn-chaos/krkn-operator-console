import { BaseApiClient } from '../utils/apiClient';
import { config } from '../config';

const API_BASE = config.apiBaseUrl;

export interface RestoreResponse {
  jobId: string;
  status: string;
  startedAt?: string;
  message?: string;
}

class BackupRestoreApi extends BaseApiClient {
  constructor() {
    super(API_BASE);
  }

  /**
   * Creates an encrypted backup and triggers a browser file download.
   * Plaintext output is only enabled with an explicit opt-out.
   *
   * @example
   * // Encrypted backup
   * await backupRestoreApi.downloadBackup('my-secret-passphrase');
   *
   * // Explicit plaintext opt-out
   * await backupRestoreApi.downloadBackup(undefined, true);
   */
  async downloadBackup(passphrase?: string, allowUnencrypted = false): Promise<void> {
    const headers: Record<string, string> = {};
    if (passphrase) {
      headers['X-Backup-Passphrase'] = btoa(new TextEncoder().encode(passphrase).reduce((s, b) => s + String.fromCharCode(b), ''));
    }
    if (allowUnencrypted) {
      headers['X-Backup-Allow-Unencrypted'] = 'true';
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
    const disposition = response.headers.get('Content-Disposition');
    const filename = disposition?.match(/filename="(.+)"/)?.[1] ||
      (encrypted ? 'krkn-backup.tar.gz.enc' : 'krkn-backup.tar.gz');

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
   * Polls the status of an async restore job.
   * GET /restore/{jobId}
   */
  async getRestoreStatus(jobId: string): Promise<RestoreResponse> {
    return this.fetchJson<RestoreResponse>(`/restore/${encodeURIComponent(jobId)}`);
  }
}

export const backupRestoreApi = new BackupRestoreApi();
