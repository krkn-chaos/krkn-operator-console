/**
 * ManagedFileSelect.test.tsx - Tests for the per-field managed-file dropdown
 */

import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { ManagedFileSelect } from './ManagedFileSelect';
import { operatorApi } from '../services/operatorApi';
import type { AvailableFilesResponse } from '../types/api';

vi.mock('../services/operatorApi');

const mockAvailableFiles: AvailableFilesResponse = {
  files: [
    {
      fileId: 'alerts-file',
      fileName: 'my-alerts.yaml',
      description: 'Custom alert profile',
      availableToAll: true,
    },
    {
      fileId: 'metrics-file',
      fileName: 'my-metrics.yaml',
      description: 'Custom metrics profile',
      availableToAll: true,
    },
  ],
};

const renderSelect = (props: Partial<ComponentProps<typeof ManagedFileSelect>> = {}) =>
  render(
    <ManagedFileSelect
      id="ALERTS_PATH"
      label="Alerts path"
      defaultPath="config/alerts.yaml"
      mountPath="/home/krkn/alerts.yaml"
      value=""
      onChange={vi.fn()}
      {...props}
    />
  );

describe('ManagedFileSelect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue(mockAvailableFiles);
  });

  it('loads managed files and shows the default option', async () => {
    renderSelect();

    await waitFor(() => {
      expect(operatorApi.getAvailableFiles).toHaveBeenCalledTimes(1);
    });

    expect(screen.getByText('Use default (config/alerts.yaml)')).toBeInTheDocument();
  });

  it('emits the selected fileId', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderSelect({ onChange });

    const toggle = await screen.findByText('Use default (config/alerts.yaml)');
    await user.click(toggle);

    const option = await screen.findByText('my-alerts.yaml');
    await user.click(option);

    expect(onChange).toHaveBeenCalledWith('alerts-file');
  });

  it('clears the selection when "Use default" is chosen', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderSelect({ value: 'alerts-file', onChange });

    const toggle = await screen.findByText('my-alerts.yaml');
    await user.click(toggle);
    await user.click(await screen.findByText('Use default (config/alerts.yaml)'));

    // undefined (not an empty string) so consumers fall back to the schema
    // default instead of storing and submitting an empty path.
    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it('renders a shared catalog instead of fetching its own', async () => {
    renderSelect({
      availableFiles: mockAvailableFiles.files,
      loading: false,
      error: null,
    });

    const toggle = await screen.findByText('Use default (config/alerts.yaml)');
    await userEvent.setup().click(toggle);

    expect(await screen.findByText('my-alerts.yaml')).toBeInTheDocument();
    expect(operatorApi.getAvailableFiles).not.toHaveBeenCalled();
  });

  it('surfaces a shared catalog error', () => {
    renderSelect({
      availableFiles: [],
      loading: false,
      error: 'catalog unavailable',
    });

    expect(screen.getByText('catalog unavailable')).toBeInTheDocument();
    expect(operatorApi.getAvailableFiles).not.toHaveBeenCalled();
  });

  it('treats a non-fileId value (such as the schema default) as "use default"', async () => {
    renderSelect({ value: 'config/alerts.yaml' });

    await waitFor(() => {
      expect(operatorApi.getAvailableFiles).toHaveBeenCalled();
    });

    expect(screen.getByText('Use default (config/alerts.yaml)')).toBeInTheDocument();
  });

  it('shows the mount path hint', async () => {
    renderSelect();

    await waitFor(() => {
      expect(operatorApi.getAvailableFiles).toHaveBeenCalled();
    });

    expect(screen.getByText('/home/krkn/alerts.yaml')).toBeInTheDocument();
  });

  it('reports a load failure', async () => {
    vi.mocked(operatorApi.getAvailableFiles).mockRejectedValue(new Error('boom'));

    renderSelect();

    expect(await screen.findByText('boom')).toBeInTheDocument();
  });

  describe('cross-field mount conflicts', () => {
    // Regression: the exported graph's volumes map is keyed by fileId, so a
    // second field selecting the same file at a different path would
    // silently overwrite the first mount. The conflicting option must be
    // rejected with an explanation instead.
    it('disables a file another field already mounts at a different path, with the reason', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderSelect({
        availableFiles: mockAvailableFiles.files,
        loading: false,
        error: null,
        takenMounts: { 'alerts-file': '/home/krkn/other.yaml' },
        onChange,
      });

      const toggle = await screen.findByText('Use default (config/alerts.yaml)');
      await user.click(toggle);

      const option = await screen.findByText('my-alerts.yaml');
      expect(option.closest('[role="option"]')).toBeDisabled();
      expect(screen.getByText(/Mounted at \/home\/krkn\/other\.yaml for another field/)).toBeInTheDocument();
      expect(screen.getByText(/one file can be mounted at only one path per node/)).toBeInTheDocument();

      await user.click(option);
      expect(onChange).not.toHaveBeenCalled();
    });

    it('keeps a file selectable when another field mounts it at the same path', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderSelect({
        availableFiles: mockAvailableFiles.files,
        loading: false,
        error: null,
        // Same mount path as this field's: harmless dedupe, stays selectable.
        takenMounts: { 'alerts-file': '/home/krkn/alerts.yaml' },
        onChange,
      });

      const toggle = await screen.findByText('Use default (config/alerts.yaml)');
      await user.click(toggle);

      const option = await screen.findByText('my-alerts.yaml');
      expect(option.closest('[role="option"]')).not.toBeDisabled();
      await user.click(option);
      expect(onChange).toHaveBeenCalledWith('alerts-file');
    });
  });
});
