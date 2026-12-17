import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Card,
  CardBody,
  CardTitle,
  Button,
  Flex,
  FlexItem,
  Modal,
  ModalVariant,
  Alert,
  AlertVariant,
  Checkbox,
  ExpandableSection,
  Spinner,
  Split,
  SplitItem,
  TextInput,
} from '@patternfly/react-core';
import { DownloadIcon, UploadIcon } from '@patternfly/react-icons';
import { useNotifications } from '../hooks/useNotifications';
import { backupRestoreApi } from '../services/backupRestoreApi';
import type { RestoreResponse } from '../services/backupRestoreApi';

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

const MIN_PASSPHRASE_LENGTH = 15;
const MAX_PASSPHRASE_LENGTH = 1024;
const RESTORE_POLL_INTERVAL_MS = 3_000;
const RESTORE_POLL_TIMEOUT_MS = 5 * 60_000;

function validatePassphrase(value: string): string | null {
  if (!value.trim()) return 'Passphrase must not be empty.';
  const length = Array.from(value).length;
  if (length < MIN_PASSPHRASE_LENGTH) {
    return `Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters.`;
  }
  if (length > MAX_PASSPHRASE_LENGTH) {
    return `Passphrase must not exceed ${MAX_PASSPHRASE_LENGTH} characters.`;
  }
  return null;
}

function isValidRemoteUploadUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password && !url.hash;
  } catch {
    return false;
  }
}

type ArchiveType = 'encrypted' | 'plain' | null;

function getArchiveType(value: string): ArchiveType {
  const name = value.split(/[?#]/, 1)[0].toLowerCase();
  if (name.endsWith('.tar.gz.enc')) return 'encrypted';
  if (name.endsWith('.tar.gz')) return 'plain';
  return null;
}

/**
 * Admin-only card for downloading and uploading operator configuration backups.
 * Backup creates and downloads an archive directly or through a presigned URL.
 * Restore accepts a file upload or a remote HTTPS/S3 source, enabling
 * cross-cluster migration without exposing S3 credentials to the browser.
 *
 * @example
 * ```tsx
 * {isAdmin && <BackupRestoreCard />}
 * ```
 */
export function BackupRestoreCard() {
  const { showSuccess, showError, showWarning } = useNotifications();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [restoreRemoteSource, setRestoreRemoteSource] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [restoreStatus, setRestoreStatus] = useState<RestoreResponse | null>(null);
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [encryptBackup, setEncryptBackup] = useState(true);
  const [backupPassphraseConfirm, setBackupPassphraseConfirm] = useState('');
  const [backupUploadUrl, setBackupUploadUrl] = useState('');
  const [preferLocalBackup, setPreferLocalBackup] = useState(false);
  const [allowLocalFallback, setAllowLocalFallback] = useState(true);
  const [remoteStorageInfo, setRemoteStorageInfo] = useState<{ configured: boolean; type?: string; bucket?: string; region?: string } | null>(null);
  const [showAdvancedBackupOptions, setShowAdvancedBackupOptions] = useState(false);
  const [restorePassphrase, setRestorePassphrase] = useState('');
  const [restorePassphraseConfirm, setRestorePassphraseConfirm] = useState('');
  const [allowUnencryptedRestore, setAllowUnencryptedRestore] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    backupRestoreApi.getBackupStorage().then(setRemoteStorageInfo).catch(() => {});
    return () => {
      pollAbortRef.current?.abort();
    };
  }, []);

  const handleDownloadBackup = async () => {
    if (encryptBackup && !backupPassphrase.trim()) {
      showError('Encryption Required', 'Enter a passphrase or uncheck encryption to explicitly allow a plaintext backup.');
      return;
    }
    if (encryptBackup) {
      const passphraseError = validatePassphrase(backupPassphrase);
      if (passphraseError) {
        showError('Invalid Passphrase', passphraseError);
        return;
      }
    }
    if (backupPassphrase && backupPassphrase !== backupPassphraseConfirm) {
      showError('Invalid Passphrase', 'Passphrases do not match.');
      return;
    }
    const uploadUrl = backupUploadUrl.trim();
    if (uploadUrl && !isValidRemoteUploadUrl(uploadUrl)) {
      showError('Invalid Upload URL', 'Use an HTTPS URL without embedded credentials or fragments.');
      return;
    }
    setIsDownloading(true);
    try {
      let download;
      if (preferLocalBackup || allowLocalFallback) {
        download = backupRestoreApi.downloadBackup(
          encryptBackup ? backupPassphrase : undefined,
          !encryptBackup,
          uploadUrl || undefined,
          {
            preferLocal: preferLocalBackup,
            allowLocalFallback,
          },
        );
      } else if (uploadUrl) {
        download = backupRestoreApi.downloadBackup(
          encryptBackup ? backupPassphrase : undefined,
          !encryptBackup,
          uploadUrl,
        );
      } else {
        download = backupRestoreApi.downloadBackup(
          encryptBackup ? backupPassphrase : undefined,
          !encryptBackup,
        );
      }
      const result = await download;
      if (uploadUrl) {
        showSuccess(
          'Backup Stored Remotely',
          'Backup archive stored at the configured HTTPS destination. The archive contains sensitive data — protect access to it.',
        );
      } else {
        if (result?.storage === 'local-fallback') {
          showWarning(
            'Remote storage unavailable',
            'The backup was downloaded locally because remote storage failed. The archive remains encrypted; check the operator storage configuration before relying on remote backups.',
            0,
          );
        } else if (result?.storage === 'remote') {
          const suffix = encryptBackup ? ' (encrypted)' : ' (unencrypted)';
          showSuccess('Backup Uploaded to S3', `Backup archive${suffix} uploaded to remote storage and downloading via presigned URL. This archive contains sensitive data — store it securely.`);
        } else {
          const suffix = encryptBackup ? ' (encrypted)' : ' (unencrypted)';
          showSuccess('Backup Downloaded', `Backup archive${suffix} saved to your downloads folder. This archive contains sensitive data — store it securely.`);
        }
      }
    } catch (error) {
      showError(
        'Backup Failed',
        error instanceof Error ? error.message : 'Failed to download backup'
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    if (file && !getArchiveType(file.name)) {
      setSelectedFile(null);
      event.target.value = '';
      showError('Unsupported backup file', 'Choose a .tar.gz or .tar.gz.enc archive.');
      return;
    }
    setSelectedFile(file);
    if (file) {
      setRestoreRemoteSource('');
      if (getArchiveType(file.name) === 'plain') {
        setRestorePassphrase('');
        setRestorePassphraseConfirm('');
      }
    }
  };

  const handleRemoteSourceChange = (value: string) => {
    setRestoreRemoteSource(value);
    if (value.trim()) {
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (getArchiveType(value) === 'plain') {
        setRestorePassphrase('');
        setRestorePassphraseConfirm('');
      }
    }
  };

  const handleOpenRestoreModal = () => {
    setSelectedFile(null);
    setRestoreRemoteSource('');
    setRestorePassphrase('');
    setRestorePassphraseConfirm('');
    setAllowUnencryptedRestore(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsRestoreModalOpen(true);
  };

  const handleBackupUploadUrlChange = (_event: React.FormEvent<HTMLInputElement>, value: string) => {
    setBackupUploadUrl(value);
    if (value.trim()) {
      setPreferLocalBackup(false);
      setAllowLocalFallback(false);
    }
  };

  const pollRestoreStatus = useCallback(
    async (jobId: string) => {
      pollAbortRef.current?.abort();
      const controller = new AbortController();
      pollAbortRef.current = controller;

      const maxAttempts = Math.ceil(RESTORE_POLL_TIMEOUT_MS / RESTORE_POLL_INTERVAL_MS);
      for (let i = 0; i < maxAttempts; i++) {
        await new Promise((r) => setTimeout(r, RESTORE_POLL_INTERVAL_MS));
        if (controller.signal.aborted) return;
        try {
          const status = await backupRestoreApi.getRestoreStatus(jobId);
          if (controller.signal.aborted) return;
          setRestoreStatus(status);
          if (status.status === 'completed') {
            showSuccess(
              'Restore Completed',
              'Configuration restored successfully. Refresh the page if the restored settings are not visible.',
              0
            );
            return;
          }
          if (status.status === 'failed' || status.status === 'interrupted') {
            showError(
              'Restore Failed',
              status.message || (status.status === 'interrupted' ? 'Restore job was interrupted' : 'Restore job failed'),
            );
            return;
          }
        } catch (error) {
          if (controller.signal.aborted) return;
          showError(
            'Restore Status Unavailable',
            `Restore job ${jobId} started, but its status could not be checked. ${
              error instanceof Error ? error.message : 'Try checking the restore status again.'
            }`,
          );
          return;
        }
      }
      if (!controller.signal.aborted) {
        showError(
          'Restore Status Timed Out',
          `Restore job ${jobId} is still running after five minutes. Check the operator logs or status endpoint.`,
        );
      }
    },
    [showSuccess, showError]
  );

  const handleRestoreConfirm = async () => {
    const remoteSource = restoreRemoteSource.trim();
    if (!selectedFile && !remoteSource) {
      showError('Backup Required', 'Select a local archive or enter a remote backup URL.');
      return;
    }
    const archiveType = getArchiveType(selectedFile?.name || remoteSource);
    if (archiveType === 'encrypted' && !restorePassphrase.trim()) {
      showError('Passphrase Required', 'Enter the passphrase for this encrypted archive.');
      return;
    }
    if (archiveType === 'plain' && !allowUnencryptedRestore) {
      showError('Plaintext Restore Blocked', 'Enable “Allow unencrypted restore” to restore this plaintext archive.');
      return;
    }
    const passphrase = archiveType === 'plain' ? undefined : restorePassphrase || undefined;
    if (restorePassphrase) {
      const passphraseError = validatePassphrase(restorePassphrase);
      if (passphraseError) {
        showError('Invalid Passphrase', passphraseError);
        return;
      }
    }
    if (restorePassphrase && restorePassphrase !== restorePassphraseConfirm) {
      showError('Invalid Passphrase', 'Passphrases do not match.');
      return;
    }
    setIsUploading(true);
    try {
      const response = selectedFile
        ? await backupRestoreApi.uploadRestore(selectedFile, passphrase, allowUnencryptedRestore)
        : await backupRestoreApi.restoreFromURL(remoteSource, passphrase, allowUnencryptedRestore);
      setIsRestoreModalOpen(false);
      setSelectedFile(null);
      setRestoreRemoteSource('');
      setRestoreStatus(response);
      showSuccess(
        'Restore Started',
        `Job ID: ${response.jobId}. Monitoring progress...`,
        8000
      );
      void pollRestoreStatus(response.jobId);
    } catch (error) {
      showError(
        'Restore Failed',
        error instanceof Error ? error.message : 'Failed to start restore'
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      <Card>
        <CardTitle>Backup & Restore</CardTitle>
        <CardBody>
          <Flex direction={{ default: 'column' }} spaceItems={{ default: 'spaceItemsLg' }}>
            <FlexItem>
              <p>
                Create an encrypted backup or restore an archive. Backups include operator configuration
                and secrets.
              </p>
            </FlexItem>

            <FlexItem>
              <Alert variant={AlertVariant.warning} title="Sensitive data" isInline isPlain>
                Backups include secrets. Store them securely.
              </Alert>
            </FlexItem>

            <FlexItem>
              <Checkbox
                id="encrypt-backup"
                label="Encrypt backup (recommended)"
                isChecked={encryptBackup}
                onChange={(_event, checked) => {
                  setEncryptBackup(checked);
                  if (!checked) {
                    setBackupPassphrase('');
                    setBackupPassphraseConfirm('');
                  }
                }}
                isDisabled={isDownloading || isUploading}
              />
              {!encryptBackup && (
                <Alert variant={AlertVariant.warning} title="Unencrypted backup" isInline isPlain>
                  This backup will contain sensitive data without encryption. Store it securely.
                </Alert>
              )}
              {encryptBackup && (
                <>
                  <label htmlFor="backup-passphrase" style={{ display: 'block', margin: '0.75rem 0 0.5rem', fontWeight: 600 }}>
                    Encryption passphrase
                  </label>
                  <TextInput
                    id="backup-passphrase"
                    type="password"
                    placeholder="Passphrase"
                    value={backupPassphrase}
                    onChange={(_event, value) => setBackupPassphrase(value)}
                    isDisabled={isDownloading || isUploading}
                    style={{ maxWidth: '300px' }}
                  />
                  <small style={{ display: 'block', marginTop: '0.5rem' }}>
                    Minimum {MIN_PASSPHRASE_LENGTH} characters.
                  </small>
                  {backupPassphrase && (
                    <>
                      <TextInput
                        id="backup-passphrase-confirm"
                        type="password"
                        placeholder="Confirm passphrase"
                        value={backupPassphraseConfirm}
                        onChange={(_event, value) => setBackupPassphraseConfirm(value)}
                        isDisabled={isDownloading || isUploading}
                        validated={backupPassphraseConfirm && backupPassphrase !== backupPassphraseConfirm ? 'error' : 'default'}
                        style={{ maxWidth: '300px', marginTop: '0.5rem' }}
                      />
                      {backupPassphraseConfirm && backupPassphrase !== backupPassphraseConfirm && (
                        <small style={{ color: 'var(--pf-v5-global--danger-color--100)', display: 'block', marginTop: '0.25rem' }}>
                          Passphrases do not match
                        </small>
                      )}
                    </>
                  )}
                </>
              )}
              <ExpandableSection
                toggleText="Advanced: remote storage options"
                isExpanded={showAdvancedBackupOptions}
                onToggle={(_event, expanded) => setShowAdvancedBackupOptions(expanded)}
              >
                {remoteStorageInfo?.configured ? (
                  <Alert variant={AlertVariant.info} title={`Remote storage: ${remoteStorageInfo.type?.toUpperCase() || 'S3'}${remoteStorageInfo.bucket ? ` (${remoteStorageInfo.bucket})` : ''}`} isInline isPlain style={{ marginBottom: '0.75rem' }}>
                    Backups are uploaded to operator-configured remote storage. Use the options below to override.
                  </Alert>
                ) : remoteStorageInfo && !remoteStorageInfo.configured ? (
                  <Alert variant={AlertVariant.custom} title="No remote storage configured" isInline isPlain style={{ marginBottom: '0.75rem' }}>
                    Backups are saved locally. Use the upload URL below to store a copy at a custom HTTPS destination.
                  </Alert>
                ) : null}
                {remoteStorageInfo?.configured && (
                  <>
                    <div style={{ marginTop: '0.75rem', marginBottom: '0.25rem', fontWeight: 600 }}>
                      Operator-managed remote storage
                    </div>
                    <Checkbox
                      id="prefer-local-backup"
                      label="Download locally only (skip remote storage)"
                      isChecked={preferLocalBackup}
                      onChange={(_event, checked) => {
                        setPreferLocalBackup(checked);
                        if (checked) {
                          setAllowLocalFallback(false);
                        }
                      }}
                      isDisabled={isDownloading || isUploading || Boolean(backupUploadUrl.trim())}
                    />
                    <Checkbox
                      id="allow-local-fallback"
                      label="Download locally if remote storage fails (recommended)"
                      isChecked={allowLocalFallback}
                      onChange={(_event, checked) => setAllowLocalFallback(checked)}
                      isDisabled={isDownloading || isUploading || Boolean(backupUploadUrl.trim())}
                    />
                    <small style={{ display: 'block', marginTop: '0.5rem' }}>
                      These options apply to operator-configured remote storage. Encryption is preserved.
                    </small>
                  </>
                )}
                <div style={{ marginTop: '1rem', fontWeight: 600 }}>
                  Custom destination (advanced)
                </div>
                <label htmlFor="backup-upload-url" style={{ display: 'block', margin: '0.5rem 0 0.5rem' }}>
                  Remote upload URL (optional)
                </label>
                <TextInput
                  id="backup-upload-url"
                  type="url"
                  placeholder="https://storage.example.com/backup.tar.gz"
                  value={backupUploadUrl}
                  onChange={handleBackupUploadUrlChange}
                  isDisabled={isDownloading || isUploading}
                  style={{ maxWidth: '500px' }}
                />
                <small style={{ display: 'block', marginTop: '0.5rem' }}>
                  HTTPS PUT; this overrides operator-managed storage and the destination host must be allowlisted by the administrator.
                </small>
              </ExpandableSection>
            </FlexItem>

            <FlexItem>
              <Split hasGutter>
                <SplitItem>
                  <Button
                    variant="primary"
                    icon={<DownloadIcon />}
                    onClick={handleDownloadBackup}
                    isLoading={isDownloading}
                    isDisabled={isUploading || (!!backupPassphrase && backupPassphrase !== backupPassphraseConfirm)}
                  >
                    {encryptBackup ? 'Download Encrypted Backup' : 'Download Unencrypted Backup'}
                  </Button>
                </SplitItem>
                <SplitItem>
                  <Button
                    variant="secondary"
                    icon={<UploadIcon />}
                    onClick={handleOpenRestoreModal}
                    isDisabled={isDownloading || isUploading}
                  >
                    Upload &amp; Restore
                  </Button>
                </SplitItem>
              </Split>
            </FlexItem>

            {restoreStatus && restoreStatus.status === 'in_progress' && (
              <FlexItem>
                <Alert variant={AlertVariant.info} title="Restore in progress" isInline>
                  <Flex spaceItems={{ default: 'spaceItemsSm' }} alignItems={{ default: 'alignItemsCenter' }}>
                    <FlexItem>
                      <Spinner size="sm" />
                    </FlexItem>
                    <FlexItem>Restore job {restoreStatus.jobId} is running...</FlexItem>
                  </Flex>
                </Alert>
              </FlexItem>
            )}
          </Flex>
        </CardBody>
      </Card>

      {/* Restore Upload Modal */}
      <Modal
        variant={ModalVariant.small}
        title="Upload & Restore"
        isOpen={isRestoreModalOpen}
        onClose={() => !isUploading && setIsRestoreModalOpen(false)}
        actions={[
          <Button
            key="restore"
            variant="danger"
            onClick={handleRestoreConfirm}
            isLoading={isUploading}
            isDisabled={(!selectedFile && !restoreRemoteSource.trim()) || (!!restorePassphrase && restorePassphrase !== restorePassphraseConfirm)}
          >
            Upload &amp; Restore
          </Button>,
          <Button
            key="cancel"
            variant="link"
            onClick={() => setIsRestoreModalOpen(false)}
            isDisabled={isUploading}
          >
            Cancel
          </Button>,
        ]}
      >
        <Flex direction={{ default: 'column' }} spaceItems={{ default: 'spaceItemsMd' }}>
          <FlexItem>
              <Alert variant={AlertVariant.warning} title="Restore replaces existing configuration" isInline>
              Users, targets, and secrets in the archive replace current values. Restore runs asynchronously.
            </Alert>
          </FlexItem>
          <FlexItem>
            <label htmlFor="restore-remote-source" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
              Remote backup URL or S3 URI (optional)
            </label>
            <TextInput
              id="restore-remote-source"
              type="text"
              placeholder="https://... or s3://bucket/key"
              value={restoreRemoteSource}
              onChange={(_event, value) => handleRemoteSourceChange(value)}
              isDisabled={isUploading}
            />
            <small style={{ display: 'block', marginTop: '0.5rem' }}>
              Use a URL/S3 URI or choose a local archive.
            </small>
          </FlexItem>
          <FlexItem>
            <label htmlFor="restore-file" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
              Or select a local backup archive
            </label>
            <input
              id="restore-file"
              ref={fileInputRef}
              type="file"
              accept=".tar.gz,.gz,.enc,application/gzip"
              onChange={handleFileChange}
              disabled={isUploading}
              data-testid="restore-file-input"
            />
            {selectedFile && (
              <small style={{ display: 'block', marginTop: '0.5rem', color: 'var(--pf-v5-global--Color--200)' }}>
                Selected: {selectedFile.name} ({formatBytes(selectedFile.size)})
              </small>
            )}
          </FlexItem>
          {getArchiveType(selectedFile?.name || restoreRemoteSource) !== 'plain' && (
            <FlexItem>
              <label htmlFor="restore-passphrase" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
                Archive passphrase
              </label>
              <TextInput
                id="restore-passphrase"
                type="password"
                placeholder="Passphrase"
                value={restorePassphrase}
                onChange={(_event, value) => setRestorePassphrase(value)}
                isDisabled={isUploading}
              />
              <small style={{ display: 'block', marginTop: '0.5rem' }}>
                Required for encrypted archives; minimum {MIN_PASSPHRASE_LENGTH} characters.
              </small>
              {restorePassphrase && (
                <>
                  <TextInput
                    id="restore-passphrase-confirm"
                    type="password"
                    placeholder="Confirm passphrase"
                    value={restorePassphraseConfirm}
                    onChange={(_event, value) => setRestorePassphraseConfirm(value)}
                    isDisabled={isUploading}
                    validated={restorePassphraseConfirm && restorePassphrase !== restorePassphraseConfirm ? 'error' : 'default'}
                    style={{ marginTop: '0.5rem' }}
                  />
                  {restorePassphraseConfirm && restorePassphrase !== restorePassphraseConfirm && (
                    <small style={{ color: 'var(--pf-v5-global--danger-color--100)', display: 'block', marginTop: '0.25rem' }}>
                      Passphrases do not match
                    </small>
                  )}
                </>
              )}
            </FlexItem>
          )}
          <FlexItem>
            <Checkbox
              id="allow-unencrypted-restore"
              label="Allow unencrypted restore (unsafe)"
              isChecked={allowUnencryptedRestore}
              onChange={(_event, checked) => setAllowUnencryptedRestore(checked)}
              isDisabled={isUploading}
            />
            {allowUnencryptedRestore && (
              <Alert variant={AlertVariant.warning} title="Unencrypted restore enabled" isInline isPlain>
                Only enable this for a trusted plaintext archive.
              </Alert>
            )}
          </FlexItem>
        </Flex>
      </Modal>
    </>
  );
}
