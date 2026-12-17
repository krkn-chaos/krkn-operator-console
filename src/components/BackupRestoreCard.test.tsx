import { render, screen, waitFor, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BackupRestoreCard } from './BackupRestoreCard';
import { backupRestoreApi } from '../services/backupRestoreApi';

vi.mock('../services/backupRestoreApi');

const mockShowSuccess = vi.fn();
const mockShowError = vi.fn();
const mockShowWarning = vi.fn();
vi.mock('../hooks/useNotifications', () => ({
  useNotifications: () => ({
    showSuccess: mockShowSuccess,
    showError: mockShowError,
    showWarning: mockShowWarning,
  }),
}));

function createTestFile(name = 'test-backup.tar.gz', size = 1024): File {
  const content = new Uint8Array(size);
  return new File([content], name, { type: 'application/gzip' });
}

describe('BackupRestoreCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(backupRestoreApi.getBackupStorage).mockResolvedValue({ configured: false });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should render download and upload buttons', () => {
    render(<BackupRestoreCard />);

    expect(screen.getByRole('button', { name: /download .*backup/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /upload & restore/i })).toBeInTheDocument();
  });

  it('should render card title and description', () => {
    render(<BackupRestoreCard />);

    expect(screen.getByText('Backup & Restore')).toBeInTheDocument();
    expect(screen.getByText(/operator configuration and secrets/i)).toBeInTheDocument();
  });

  it('should render sensitive data warning', () => {
    render(<BackupRestoreCard />);

    expect(screen.getByText('Sensitive data')).toBeInTheDocument();
    expect(screen.getByText(/Backups include secrets/i)).toBeInTheDocument();
  });

  it('should distinguish operator-managed and custom remote storage controls', async () => {
    const localRender = render(<BackupRestoreCard />);
    const localUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await localUser.click(screen.getByRole('button', { name: /Advanced: remote storage options/i }));
    await waitFor(() => expect(screen.getByText('No remote storage configured')).toBeInTheDocument());
    expect(screen.queryByText('Operator-managed remote storage')).not.toBeInTheDocument();
    expect(screen.getByText('Custom destination (advanced)')).toBeInTheDocument();
    expect(screen.getByLabelText('Remote upload URL (optional)')).toHaveAttribute('id', 'backup-upload-url');
    expect(screen.getByText(/this overrides operator-managed storage/i)).toBeInTheDocument();

    localRender.unmount();
    vi.mocked(backupRestoreApi.getBackupStorage).mockResolvedValue({
      configured: true,
      type: 's3',
      bucket: 'test-bucket',
    });
    render(<BackupRestoreCard />);
    const configuredUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await configuredUser.click(screen.getByRole('button', { name: /Advanced: remote storage options/i }));
    await waitFor(() => expect(screen.getByText('Operator-managed remote storage')).toBeInTheDocument());
    expect(screen.getByText('Custom destination (advanced)')).toBeInTheDocument();
    expect(screen.getByLabelText('Download locally only (skip remote storage)')).toBeEnabled();
    expect(screen.getByLabelText('Download locally if remote storage fails (recommended)')).toBeEnabled();

    const uploadInput = screen.getByLabelText('Remote upload URL (optional)');
    await configuredUser.type(uploadInput, 'https://storage.example.test/backup.tar.gz');
    expect(screen.getByLabelText('Download locally only (skip remote storage)')).toBeDisabled();
    expect(screen.getByLabelText('Download locally if remote storage fails (recommended)')).toBeDisabled();
  });

  describe('Backup Download', () => {
    it('should call downloadBackup on button click', async () => {
      vi.mocked(backupRestoreApi.downloadBackup).mockResolvedValue({ storage: 'local' });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.type(screen.getByPlaceholderText('Passphrase'), 'test-passphrase');
      await user.type(screen.getByPlaceholderText('Confirm passphrase'), 'test-passphrase');
      await user.click(screen.getByRole('button', { name: /download .*backup/i }));

      await waitFor(() => {
        expect(backupRestoreApi.downloadBackup).toHaveBeenCalledWith(
          'test-passphrase',
          false,
          undefined,
          { preferLocal: false, allowLocalFallback: true },
        );
        expect(mockShowSuccess).toHaveBeenCalledWith(
          'Backup Downloaded',
          'Backup archive (encrypted) saved to your downloads folder. This archive contains sensitive data — store it securely.'
        );
      });
    });

    it('should show error notification on download failure', async () => {
      vi.mocked(backupRestoreApi.downloadBackup).mockRejectedValue(
        new Error('Backup failed: no resources')
      );

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.type(screen.getByPlaceholderText('Passphrase'), 'test-passphrase');
      await user.type(screen.getByPlaceholderText('Confirm passphrase'), 'test-passphrase');
      await user.click(screen.getByRole('button', { name: /download .*backup/i }));

      await waitFor(() => {
        expect(mockShowError).toHaveBeenCalledWith(
          'Backup Failed',
          'Backup failed: no resources'
        );
      });
    });

    it('should reject a short encryption passphrase before downloading', async () => {
      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.type(screen.getByPlaceholderText('Passphrase'), 'short-pass');
      await user.type(screen.getByPlaceholderText('Confirm passphrase'), 'short-pass');
      await user.click(screen.getByRole('button', { name: /download encrypted backup/i }));

      await waitFor(() => {
        expect(mockShowError).toHaveBeenCalledWith(
          'Invalid Passphrase',
          'Passphrase must be at least 15 characters.'
        );
      });
      expect(backupRestoreApi.downloadBackup).not.toHaveBeenCalled();
    });

    it('should disable upload button while downloading', async () => {
      let resolveDownload: (value: { storage: 'local' }) => void;
      vi.mocked(backupRestoreApi.downloadBackup).mockImplementation(
        () => new Promise<{ storage: 'local' }>((resolve) => { resolveDownload = resolve; })
      );

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.type(screen.getByPlaceholderText('Passphrase'), 'test-passphrase');
      await user.type(screen.getByPlaceholderText('Confirm passphrase'), 'test-passphrase');
      await user.click(screen.getByRole('button', { name: /download .*backup/i }));

      expect(screen.getByRole('button', { name: /upload & restore/i })).toBeDisabled();

      await act(async () => { resolveDownload!({ storage: 'local' }); });
    });
  });

  describe('Restore Upload', () => {
    it('should open restore modal on button click', async () => {
      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));

      await waitFor(() => {
        expect(screen.getByText('Or select a local backup archive')).toBeInTheDocument();
        expect(screen.getByText(/Restore replaces existing configuration/i)).toBeInTheDocument();
        expect(screen.getByText(/Users, targets, and secrets in the archive/i)).toBeInTheDocument();
      });
    });

    it('should disable restore confirm button when no file is selected', async () => {
      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));

      await waitFor(() => {
        const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
        const modalConfirm = confirmButtons[confirmButtons.length - 1];
        expect(modalConfirm).toBeDisabled();
      });
    });

    it('should enable restore confirm button after file selection', async () => {
      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));

      const fileInput = screen.getByTestId('restore-file-input');
      const file = createTestFile();
      await user.upload(fileInput, file);

      await waitFor(() => {
        const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
        const modalConfirm = confirmButtons[confirmButtons.length - 1];
        expect(modalConfirm).not.toBeDisabled();
      });
    });

    it('should start a restore from a remote S3 source', async () => {
      vi.mocked(backupRestoreApi.restoreFromURL).mockResolvedValue({
        jobId: 'restore-s3',
        status: 'in_progress',
        message: 'Restore started',
      });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));
      await user.type(
        screen.getByLabelText(/Remote backup URL or S3 URI/i),
        's3://backup-bucket/krkn-operator/backups/backup.tar.gz'
      );
      await user.click(screen.getByLabelText('Allow unencrypted restore (unsafe)'));

      const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
      expect(confirmButtons[confirmButtons.length - 1]).not.toBeDisabled();
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await waitFor(() => {
        expect(backupRestoreApi.restoreFromURL).toHaveBeenCalledWith(
          's3://backup-bucket/krkn-operator/backups/backup.tar.gz',
          undefined,
          true
        );
      });
    });

    it('should show selected file info', async () => {
      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));

      const fileInput = screen.getByTestId('restore-file-input');
      const file = createTestFile('my-backup.tar.gz', 2048);
      await user.upload(fileInput, file);

      await waitFor(() => {
        expect(screen.getByText(/my-backup\.tar\.gz/)).toBeInTheDocument();
        expect(screen.getByText(/2 KB/)).toBeInTheDocument();
      });
    });

    it('should call uploadRestore and show success on confirm', async () => {
      vi.mocked(backupRestoreApi.uploadRestore).mockResolvedValue({
        jobId: 'restore-123',
        status: 'in_progress',
        message: 'Restore started',
      });
      vi.mocked(backupRestoreApi.getRestoreStatus).mockResolvedValue({
        jobId: 'restore-123',
        status: 'completed',
      });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));

      const fileInput = screen.getByTestId('restore-file-input');
      await user.upload(fileInput, createTestFile());
      await user.click(screen.getByLabelText('Allow unencrypted restore (unsafe)'));

      const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await waitFor(() => {
        expect(backupRestoreApi.uploadRestore).toHaveBeenCalled();
        expect(mockShowSuccess).toHaveBeenCalledWith(
          'Restore Started',
          expect.stringContaining('restore-123'),
          8000
        );
      });
    });

    it('should show error notification on upload failure', async () => {
      vi.mocked(backupRestoreApi.uploadRestore).mockRejectedValue(
        new Error('Invalid backup file')
      );

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));

      const fileInput = screen.getByTestId('restore-file-input');
      await user.upload(fileInput, createTestFile());
      await user.click(screen.getByLabelText('Allow unencrypted restore (unsafe)'));

      const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await waitFor(() => {
        expect(mockShowError).toHaveBeenCalledWith(
          'Restore Failed',
          'Invalid backup file'
        );
      });
    });

    it('should show in-progress status after restore starts', async () => {
      vi.mocked(backupRestoreApi.uploadRestore).mockResolvedValue({
        jobId: 'restore-progress',
        status: 'in_progress',
        message: 'Restore started',
      });
      vi.mocked(backupRestoreApi.getRestoreStatus).mockResolvedValue({
        jobId: 'restore-progress',
        status: 'in_progress',
      });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));

      const fileInput = screen.getByTestId('restore-file-input');
      await user.upload(fileInput, createTestFile());
      await user.click(screen.getByLabelText('Allow unencrypted restore (unsafe)'));

      const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await waitFor(() => {
        expect(screen.getByText(/Restore in progress/i)).toBeInTheDocument();
      });
    });

    it('should poll restore status and show success on completion', async () => {
      vi.mocked(backupRestoreApi.uploadRestore).mockResolvedValue({
        jobId: 'restore-poll',
        status: 'in_progress',
        message: 'Restore started',
      });
      vi.mocked(backupRestoreApi.getRestoreStatus).mockResolvedValue({
        jobId: 'restore-poll',
        status: 'completed',
      });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));
      const fileInput = screen.getByTestId('restore-file-input');
      await user.upload(fileInput, createTestFile());
      await user.click(screen.getByLabelText('Allow unencrypted restore (unsafe)'));

      const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await waitFor(() => {
        expect(backupRestoreApi.uploadRestore).toHaveBeenCalled();
      });

      await act(async () => {
        vi.advanceTimersByTime(3500);
      });

      await waitFor(() => {
        expect(backupRestoreApi.getRestoreStatus).toHaveBeenCalledWith('restore-poll');
        expect(mockShowSuccess).toHaveBeenCalledWith(
          'Restore Completed',
          'Configuration restored successfully. Refresh the page if the restored settings are not visible.',
          0
        );
      });
    });

    it('should show error when polled restore status is failed', async () => {
      vi.mocked(backupRestoreApi.uploadRestore).mockResolvedValue({
        jobId: 'restore-fail',
        status: 'in_progress',
      });
      vi.mocked(backupRestoreApi.getRestoreStatus).mockResolvedValue({
        jobId: 'restore-fail',
        status: 'failed',
        message: 'Archive corrupt',
      });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));
      const fileInput = screen.getByTestId('restore-file-input');
      await user.upload(fileInput, createTestFile());
      await user.click(screen.getByLabelText('Allow unencrypted restore (unsafe)'));

      const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await waitFor(() => {
        expect(backupRestoreApi.uploadRestore).toHaveBeenCalled();
      });

      await act(async () => {
        vi.advanceTimersByTime(3500);
      });

      await waitFor(() => {
        expect(mockShowError).toHaveBeenCalledWith('Restore Failed', 'Archive corrupt');
      });
    });

    it('should show error when polled restore status is interrupted', async () => {
      vi.mocked(backupRestoreApi.uploadRestore).mockResolvedValue({
        jobId: 'restore-interrupted',
        status: 'in_progress',
      });
      vi.mocked(backupRestoreApi.getRestoreStatus).mockResolvedValue({
        jobId: 'restore-interrupted',
        status: 'interrupted',
        message: 'Restore interrupted after the operator lease expired',
      });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));
      await user.upload(screen.getByTestId('restore-file-input'), createTestFile());
      await user.click(screen.getByLabelText('Allow unencrypted restore (unsafe)'));

      const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await waitFor(() => {
        expect(backupRestoreApi.uploadRestore).toHaveBeenCalled();
      });

      await act(async () => {
        vi.advanceTimersByTime(3500);
      });

      await waitFor(() => {
        expect(mockShowError).toHaveBeenCalledWith(
          'Restore Failed',
          'Restore interrupted after the operator lease expired',
        );
      });
    });

    it('should default to encrypted downloads', () => {
      render(<BackupRestoreCard />);
      expect(screen.getByLabelText('Encrypt backup (recommended)')).toBeChecked();
      expect(screen.getByRole('button', { name: /download encrypted backup/i })).toBeInTheDocument();
    });

    it('should pass passphrase to downloadBackup API', async () => {
      vi.mocked(backupRestoreApi.downloadBackup).mockResolvedValue({ storage: 'local' });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      const passphraseInput = screen.getByPlaceholderText('Passphrase');
      await user.type(passphraseInput, 'test-passphrase');
      const confirmInput = screen.getByPlaceholderText('Confirm passphrase');
      await user.type(confirmInput, 'test-passphrase');
      await user.click(screen.getByRole('button', { name: /download encrypted backup/i }));

      await waitFor(() => {
        expect(backupRestoreApi.downloadBackup).toHaveBeenCalledWith(
          'test-passphrase',
          false,
          undefined,
          { preferLocal: false, allowLocalFallback: true },
        );
      });
    });

    it('should store the backup at an HTTPS remote URL when provided', async () => {
      vi.mocked(backupRestoreApi.downloadBackup).mockResolvedValue({ storage: 'remote' });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /Advanced: remote storage options/i }));
      await user.type(screen.getByPlaceholderText('Passphrase'), 'test-passphrase');
      await user.type(screen.getByPlaceholderText('Confirm passphrase'), 'test-passphrase');
      await user.type(screen.getByLabelText(/Remote upload URL/i), 'https://storage.example.test/backup.tar.gz');
      await user.click(screen.getByRole('button', { name: /download encrypted backup/i }));

      await waitFor(() => {
        expect(backupRestoreApi.downloadBackup).toHaveBeenCalledWith(
          'test-passphrase',
          false,
          'https://storage.example.test/backup.tar.gz',
        );
        expect(mockShowSuccess).toHaveBeenCalledWith(
          'Backup Stored Remotely',
          'Backup archive stored at the configured HTTPS destination. The archive contains sensitive data — protect access to it.',
        );
      });
    });

    it('should allow a local fallback when remote storage fails', async () => {
      vi.mocked(backupRestoreApi.downloadBackup).mockResolvedValue({ storage: 'local-fallback' });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /Advanced: remote storage options/i }));
      await user.type(screen.getByPlaceholderText('Passphrase'), 'test-passphrase');
      await user.type(screen.getByPlaceholderText('Confirm passphrase'), 'test-passphrase');
      await user.click(screen.getByRole('button', { name: /download encrypted backup/i }));

      await waitFor(() => {
        expect(backupRestoreApi.downloadBackup).toHaveBeenCalledWith(
          'test-passphrase',
          false,
          undefined,
          { preferLocal: false, allowLocalFallback: true },
        );
        expect(mockShowWarning).toHaveBeenCalledWith(
          'Remote storage unavailable',
          expect.stringContaining('downloaded locally'),
          0,
        );
      });
    });

    it('should allow bypassing remote storage for one backup', async () => {
      vi.mocked(backupRestoreApi.downloadBackup).mockResolvedValue({ storage: 'local' });
      vi.mocked(backupRestoreApi.getBackupStorage).mockResolvedValue({ configured: true, type: 's3', bucket: 'test-bucket' });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /Advanced: remote storage options/i }));
      await user.type(screen.getByPlaceholderText('Passphrase'), 'test-passphrase');
      await user.type(screen.getByPlaceholderText('Confirm passphrase'), 'test-passphrase');
      await user.click(screen.getByLabelText('Download locally only (skip remote storage)'));
      await user.click(screen.getByRole('button', { name: /download encrypted backup/i }));

      await waitFor(() => {
        expect(backupRestoreApi.downloadBackup).toHaveBeenCalledWith(
          'test-passphrase',
          false,
          undefined,
          { preferLocal: true, allowLocalFallback: false },
        );
      });
    });

    it('should require an explicit opt-out for an unencrypted backup', async () => {
      vi.mocked(backupRestoreApi.downloadBackup).mockResolvedValue({ storage: 'local' });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByLabelText('Encrypt backup (recommended)'));
      await user.click(screen.getByRole('button', { name: /download unencrypted backup/i }));

      await waitFor(() => {
        expect(backupRestoreApi.downloadBackup).toHaveBeenCalledWith(
          undefined,
          true,
          undefined,
          { preferLocal: false, allowLocalFallback: true },
        );
        expect(mockShowSuccess).toHaveBeenCalledWith(
          'Backup Downloaded',
          'Backup archive (unencrypted) saved to your downloads folder. This archive contains sensitive data — store it securely.'
        );
      });
    });

    it('should clear both backup passphrase fields when encryption is disabled', async () => {
      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.type(screen.getByPlaceholderText('Passphrase'), 'test-passphrase');
      await user.type(screen.getByPlaceholderText('Confirm passphrase'), 'test-passphrase');
      await user.click(screen.getByLabelText('Encrypt backup (recommended)'));

      expect(screen.queryByPlaceholderText('Passphrase')).not.toBeInTheDocument();
      expect(screen.queryByPlaceholderText('Confirm passphrase')).not.toBeInTheDocument();
    });

    it('should clear restore passphrase when modal opens', async () => {
      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));

      await waitFor(() => {
        const restorePassInput = screen.getByLabelText('Archive passphrase');
        expect(restorePassInput).toHaveValue('');
      });
    });

    it('should clear restore passphrase when a plaintext archive is selected', async () => {
      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));
      await user.type(screen.getByLabelText('Archive passphrase'), 'decrypt-passphrase');
      await user.type(screen.getByPlaceholderText('Confirm passphrase'), 'decrypt-passphrase');
      await user.upload(screen.getByTestId('restore-file-input'), createTestFile());

      expect(screen.queryByLabelText('Archive passphrase')).not.toBeInTheDocument();
    });

    it('should pass passphrase to uploadRestore API', async () => {
      vi.mocked(backupRestoreApi.uploadRestore).mockResolvedValue({
        jobId: 'restore-enc',
        status: 'in_progress',
      });
      vi.mocked(backupRestoreApi.getRestoreStatus).mockResolvedValue({
        jobId: 'restore-enc',
        status: 'completed',
      });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));

      const fileInput = screen.getByTestId('restore-file-input');
      await user.upload(fileInput, createTestFile('backup.tar.gz.enc'));

      await waitFor(() => {
        const restorePassInputs = screen.getAllByPlaceholderText('Passphrase');
        const restorePassInput = restorePassInputs[restorePassInputs.length - 1];
        expect(restorePassInput).toBeInTheDocument();
      });

      const restorePassInputs = screen.getAllByPlaceholderText('Passphrase');
      const restorePassInput = restorePassInputs[restorePassInputs.length - 1];
      await user.type(restorePassInput, 'decrypt-passphrase');

      const confirmPassInput = screen.getByPlaceholderText('Confirm passphrase');
      await user.type(confirmPassInput, 'decrypt-passphrase');

      const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await waitFor(() => {
        expect(backupRestoreApi.uploadRestore).toHaveBeenCalledWith(
          expect.any(File),
          'decrypt-passphrase',
          false
        );
      });
    });

    it('should pass the explicit plaintext opt-out to uploadRestore API', async () => {
      vi.mocked(backupRestoreApi.uploadRestore).mockResolvedValue({
        jobId: 'restore-plain',
        status: 'in_progress',
      });

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));
      await user.upload(screen.getByTestId('restore-file-input'), createTestFile());
      await user.click(screen.getByLabelText('Allow unencrypted restore (unsafe)'));

      const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await waitFor(() => {
        expect(backupRestoreApi.uploadRestore).toHaveBeenCalledWith(
          expect.any(File),
          undefined,
          true
        );
      });
    });

    it('should accept encrypted .tar.gz.enc files in restore file input', async () => {
      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));

      const fileInput = screen.getByTestId('restore-file-input');
      expect(fileInput).toHaveAttribute('accept', '.tar.gz,.gz,.enc,application/gzip');
    });

    it('should reject files without a supported archive extension', async () => {
      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));
      fireEvent.change(screen.getByTestId('restore-file-input'), {
        target: { files: [createTestFile('backup.tar')] },
      });

      await waitFor(() => {
        expect(mockShowError).toHaveBeenCalledWith(
          'Unsupported backup file',
          'Choose a .tar.gz or .tar.gz.enc archive.'
        );
      });
      expect(screen.queryByText(/backup\.tar \(/i)).not.toBeInTheDocument();
    });

    it('should explain that plaintext restore requires explicit opt-out', async () => {
      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));
      await user.upload(screen.getByTestId('restore-file-input'), createTestFile());
      const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await waitFor(() => {
        expect(mockShowError).toHaveBeenCalledWith(
          'Plaintext Restore Blocked',
          'Enable “Allow unencrypted restore” to restore this plaintext archive.'
        );
      });
      expect(backupRestoreApi.uploadRestore).not.toHaveBeenCalled();
    });

    it('should report restore status polling errors', async () => {
      vi.mocked(backupRestoreApi.uploadRestore).mockResolvedValue({
        jobId: 'restore-status-error',
        status: 'in_progress',
      });
      vi.mocked(backupRestoreApi.getRestoreStatus).mockRejectedValue(new Error('network unavailable'));

      render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));
      await user.upload(screen.getByTestId('restore-file-input'), createTestFile());
      await user.click(screen.getByLabelText('Allow unencrypted restore (unsafe)'));
      const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await act(async () => {
        vi.advanceTimersByTime(3500);
      });

      await waitFor(() => {
        expect(mockShowError).toHaveBeenCalledWith(
          'Restore Status Unavailable',
          expect.stringContaining('network unavailable')
        );
      });
    });

    it('should stop polling on unmount', async () => {
      vi.mocked(backupRestoreApi.uploadRestore).mockResolvedValue({
        jobId: 'restore-unmount',
        status: 'in_progress',
      });
      vi.mocked(backupRestoreApi.getRestoreStatus).mockResolvedValue({
        jobId: 'restore-unmount',
        status: 'in_progress',
      });

      const { unmount } = render(<BackupRestoreCard />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      await user.click(screen.getByRole('button', { name: /upload & restore/i }));
      const fileInput = screen.getByTestId('restore-file-input');
      await user.upload(fileInput, createTestFile());
      await user.click(screen.getByLabelText('Allow unencrypted restore (unsafe)'));

      const confirmButtons = screen.getAllByRole('button', { name: /upload & restore/i });
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await waitFor(() => {
        expect(backupRestoreApi.uploadRestore).toHaveBeenCalled();
      });

      unmount();

      const statusCallsBefore = vi.mocked(backupRestoreApi.getRestoreStatus).mock.calls.length;

      await act(async () => {
        vi.advanceTimersByTime(10000);
      });

      expect(vi.mocked(backupRestoreApi.getRestoreStatus).mock.calls.length).toBe(
        statusCallsBefore
      );
    });
  });
});
