/**
 * ManagedFileField.test.tsx - tests for the shared file-field renderer,
 * including the no-mount-path block and shared-catalog passthrough.
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ManagedFileField } from './ManagedFileField';
import { operatorApi } from '../services/operatorApi';
import type { ScenarioField } from '../types/api';

vi.mock('../services/operatorApi');

const fileField: ScenarioField = {
  name: 'alerts-path',
  variable: 'ALERTS_PATH',
  short_description: 'Alerts path',
  description: 'Alert profile to use',
  type: 'file',
  required: false,
  default: 'config/alerts.yaml',
  mount_path: '/home/krkn/alerts.yaml',
};

const sharedFiles = {
  files: [
    { fileId: 'alerts-file', fileName: 'my-alerts.yaml', availableToAll: true },
  ],
  loading: false,
  error: null,
};

describe('ManagedFileField', () => {
  it('renders the managed-file dropdown for a field with a mount path', () => {
    render(
      <ManagedFileField
        field={fileField}
        value={undefined}
        onChange={vi.fn()}
        sharedFiles={sharedFiles}
      />,
    );

    expect(screen.getByText('Use default (config/alerts.yaml)')).toBeInTheDocument();
    expect(screen.getByText('/home/krkn/alerts.yaml')).toBeInTheDocument();
  });

  it('blocks selection for a field without a mount path', () => {
    const mountless = { ...fileField, mount_path: undefined };
    render(
      <ManagedFileField
        field={mountless}
        value={undefined}
        onChange={vi.fn()}
        sharedFiles={sharedFiles}
      />,
    );

    // No dropdown to select from: a selection could never be mounted.
    expect(screen.getByText('Managed files cannot be used for this field')).toBeInTheDocument();
    expect(screen.queryByText('Use default (config/alerts.yaml)')).not.toBeInTheDocument();
  });

  it('emits the selected fileId through the field variable', async () => {
    const onChange = vi.fn();
    render(
      <ManagedFileField
        field={fileField}
        value={undefined}
        onChange={onChange}
        sharedFiles={sharedFiles}
      />,
    );

    await userEvent.setup().click(screen.getByText('Use default (config/alerts.yaml)'));
    await userEvent.setup().click(await screen.findByText('my-alerts.yaml'));

    expect(onChange).toHaveBeenCalledWith('ALERTS_PATH', 'alerts-file');
  });

  it('emits undefined when "Use default" is chosen', async () => {
    const onChange = vi.fn();
    render(
      <ManagedFileField
        field={fileField}
        value="alerts-file"
        onChange={onChange}
        sharedFiles={sharedFiles}
      />,
    );

    const toggle = await screen.findByText('my-alerts.yaml');
    const user = userEvent.setup();
    await user.click(toggle);
    await user.click(await screen.findByText('Use default (config/alerts.yaml)'));

    expect(onChange).toHaveBeenCalledWith('ALERTS_PATH', undefined);
  });

  it('uses the shared catalog instead of fetching', () => {
    render(
      <ManagedFileField
        field={fileField}
        value={undefined}
        onChange={vi.fn()}
        sharedFiles={sharedFiles}
      />,
    );

    expect(operatorApi.getAvailableFiles).not.toHaveBeenCalled();
  });
});
