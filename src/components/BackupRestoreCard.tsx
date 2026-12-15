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

/**
 * Admin-only card for downloading and uploading operator configuration backups.
 * Backup creates and downloads a tar.gz archive directly.
 * Restore accepts a file upload, enabling cross-cluster migration.
 *
 * @example
 * ```tsx
 * {isAdmin && <BackupRestoreCard />}
 * ```
 */
export function BackupRestoreCard() {
  const { showSuccess, showError } = useNotifications();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [restoreStatus, setRestoreStatus] = useState<RestoreResponse | null>(null);
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [encryptBackup, setEncryptBackup] = useState(true);
  const [restorePassphrase, setRestorePassphrase] = useState('');
  const [allowUnencryptedRestore, setAllowUnencryptedRestore] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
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
    setIsDownloading(true);
    try {
      await backupRestoreApi.downloadBackup(
        encryptBackup ? backupPassphrase : undefined,
        !encryptBackup
      );
      const suffix = encryptBackup ? ' (encrypted)' : ' (unencrypted)';
      showSuccess('Backup Downloaded', `Backup archive${suffix} saved to your downloads folder.`);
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
    setSelectedFile(file);
  };

  const handleOpenRestoreModal = () => {
    setSelectedFile(null);
    setRestorePassphrase('');
    setAllowUnencryptedRestore(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsRestoreModalOpen(true);
  };

  const pollRestoreStatus = useCallback(
    async (jobId: string) => {
      pollAbortRef.current?.abort();
      const controller = new AbortController();
      pollAbortRef.current = controller;

      const maxAttempts = 60;
      const interval = 3000;
      for (let i = 0; i < maxAttempts; i++) {
        await new Promise((r) => setTimeout(r, interval));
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
          if (status.status === 'failed') {
            showError('Restore Failed', status.message || 'Restore job failed');
            return;
          }
        } catch {
          break;
        }
      }
    },
    [showSuccess, showError]
  );

  const handleRestoreConfirm = async () => {
    if (!selectedFile) return;
    if (restorePassphrase) {
      const passphraseError = validatePassphrase(restorePassphrase);
      if (passphraseError) {
        showError('Invalid Passphrase', passphraseError);
        return;
      }
    }
    setIsUploading(true);
    try {
      const response = await backupRestoreApi.uploadRestore(
        selectedFile,
        restorePassphrase || undefined,
        allowUnencryptedRestore
      );
      setIsRestoreModalOpen(false);
      setSelectedFile(null);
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
        error instanceof Error ? error.message : 'Failed to upload backup'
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
                Download a backup of all configuration data including users, user groups, targets, and
                secrets. Upload a backup archive to restore configuration, including cross-cluster
                migration.
              </p>
            </FlexItem>

            <FlexItem>
              <Alert variant={AlertVariant.warning} title="Sensitive data" isInline isPlain>
                The backup archive contains secrets and should be treated as sensitive information.
                Store it securely.
              </Alert>
            </FlexItem>

            <FlexItem>
              <Checkbox
                id="encrypt-backup"
                label="Encrypt backup (recommended)"
                isChecked={encryptBackup}
                onChange={(_event, checked) => {
                  setEncryptBackup(checked);
                  if (!checked) setBackupPassphrase('');
                }}
                isDisabled={isDownloading || isUploading}
              />
              {!encryptBackup && (
                <Alert variant={AlertVariant.warning} title="Unencrypted backup" isInline isPlain>
                  This backup will contain sensitive data without encryption. Store it securely.
                </Alert>
              )}
              <label htmlFor="backup-passphrase" style={{ display: 'block', margin: '0.75rem 0 0.5rem', fontWeight: 600 }}>
                Encryption passphrase
              </label>
              <TextInput
                id="backup-passphrase"
                type="password"
                placeholder="Passphrase"
                value={backupPassphrase}
                onChange={(_event, value) => setBackupPassphrase(value)}
                isDisabled={!encryptBackup || isDownloading || isUploading}
                style={{ maxWidth: '300px' }}
              />
              {encryptBackup && (
                <small style={{ display: 'block', marginTop: '0.5rem' }}>
                  Use at least {MIN_PASSPHRASE_LENGTH} characters. Spaces and long passphrases are allowed.
                </small>
              )}
            </FlexItem>

            <FlexItem>
              <Split hasGutter>
                <SplitItem>
                  <Button
                    variant="primary"
                    icon={<DownloadIcon />}
                    onClick={handleDownloadBackup}
                    isLoading={isDownloading}
                    isDisabled={isUploading}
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
            isDisabled={!selectedFile}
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
            <Alert variant={AlertVariant.warning} title="This will replace backed-up configuration" isInline>
              Current users, user groups, targets, and secrets included in the backup
              will be replaced with the backed-up versions. Restore runs asynchronously.
            </Alert>
          </FlexItem>
          <FlexItem>
            <label htmlFor="restore-file" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
              Select Backup Archive
            </label>
            <input
              id="restore-file"
              ref={fileInputRef}
              type="file"
              accept=".tar.gz,.tar.gz.enc"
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
          <FlexItem>
            <label htmlFor="restore-passphrase" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
              Passphrase (required for encrypted archives)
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
              When provided, the passphrase must be at least {MIN_PASSPHRASE_LENGTH} characters.
            </small>
          </FlexItem>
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
