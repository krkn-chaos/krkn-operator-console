/**
 * ManagedFileSelect.test.tsx - Tests for the per-field managed-file dropdown
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { ManagedFileSelect } from './ManagedFileSelect';
import { operatorApi } from '../services/operatorApi';
import type { AvailableFilesResponse, CategoriesListResponse } from '../types/api';

vi.mock('../services/operatorApi');

const mockAvailableFiles: AvailableFilesResponse = {
  files: [
    {
      fileId: 'alerts-file',
      fileName: 'my-alerts.yaml',
      description: 'Custom alert profile',
      availableToAll: true,
      fileType: 'alerts',
      categories: ['production'],
    },
    {
      fileId: 'metrics-file',
      fileName: 'my-metrics.yaml',
      description: 'Custom metrics profile',
      availableToAll: true,
    },
    {
      fileId: 'workflow-file',
      fileName: 'my-workflow.yaml',
      workflowName: 'zone-outage',
      description: 'Zone outage workflow',
      availableToAll: true,
      filePurpose: 'workflow-template',
    },
  ],
};

const mockCategories: CategoriesListResponse = {
  categories: [
    { name: 'production', color: '#0088ce', availableToAll: true },
    { name: 'canary', color: '#3f9c35', availableToAll: true },
  ],
  total: 2,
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
    vi.mocked(operatorApi.getCategories).mockResolvedValue(mockCategories);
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

  describe('file type and category decoration', () => {
    const openMenu = async () => {
      const toggle = await screen.findByText('Use default (config/alerts.yaml)');
      await userEvent.setup().click(toggle);
    };

    // The stripe only renders once the (self-fetched or provided) category
    // catalog resolves, so wait for it instead of querying synchronously.
    const findOptionStripe = async (optionText: string, ariaLabel: string) => {
      const option = await screen.findByText(optionText);
      const optionRoot = option.closest('[role="option"]');
      await waitFor(() => {
        expect(optionRoot?.querySelector(`[aria-label="${ariaLabel}"]`)).not.toBeNull();
      });
      return optionRoot as HTMLElement;
    };

    it('uses a provided category catalog instead of fetching its own', async () => {
      renderSelect({
        availableFiles: mockAvailableFiles.files,
        loading: false,
        error: null,
        categories: mockCategories.categories,
      });

      await openMenu();

      await findOptionStripe('my-alerts.yaml', 'Categories: production');
      // The parent's catalog wins: no category request of our own.
      expect(operatorApi.getCategories).not.toHaveBeenCalled();
    });

    it('shows the file type next to the file name, like the File Management table', async () => {
      renderSelect({
        availableFiles: mockAvailableFiles.files,
        loading: false,
        error: null,
      });

      await openMenu();

      expect(await screen.findByText('alerts')).toBeInTheDocument();
      // The untyped file renders no type label.
      expect(screen.queryByText('metrics')).not.toBeInTheDocument();
    });

    it('shows the purpose-derived "workflow" type for workflow files without a user type', async () => {
      renderSelect({
        availableFiles: mockAvailableFiles.files,
        loading: false,
        error: null,
      });

      await openMenu();

      expect(await screen.findByText('workflow')).toBeInTheDocument();
    });

    it('renders a category stripe on the left of a categorized file option', async () => {
      renderSelect({
        availableFiles: mockAvailableFiles.files,
        loading: false,
        error: null,
      });

      await openMenu();

      const optionRoot = await findOptionStripe('my-alerts.yaml', 'Categories: production');
      const stripe = optionRoot.querySelector('[aria-label="Categories: production"]');
      // The stripe must not add a tab stop inside the option: keyboard users
      // pick options with arrow keys and could not select from the stripe.
      expect(stripe?.getAttribute('tabindex')).toBeNull();
    });

    it('drops category names without a visible definition, matching the runs/file lists', async () => {
      renderSelect({
        availableFiles: [
          { ...mockAvailableFiles.files[0], categories: ['production', 'secret-category'] },
        ],
        loading: false,
        error: null,
      });

      await openMenu();

      const optionRoot = await findOptionStripe('my-alerts.yaml', 'Categories: production');
      expect(optionRoot.querySelector('[aria-label*="secret-category"]')).toBeNull();
    });

    it('renders no stripe when the file has no categories', async () => {
      renderSelect({
        availableFiles: [mockAvailableFiles.files[1]],
        loading: false,
        error: null,
      });

      await openMenu();

      const option = await screen.findByText('my-metrics.yaml');
      expect(option.closest('[role="option"]')?.querySelector('[aria-label^="Categories:"]')).toBeNull();
    });

    it('shows the category names in a tooltip when hovering the option stripe', async () => {
      const user = userEvent.setup();
      renderSelect({
        availableFiles: mockAvailableFiles.files,
        loading: false,
        error: null,
      });

      const toggle = await screen.findByText('Use default (config/alerts.yaml)');
      await user.click(toggle);

      const optionRoot = await findOptionStripe('my-alerts.yaml', 'Categories: production');
      const stripe = optionRoot.querySelector('[aria-label="Categories: production"]');

      fireEvent.mouseEnter(stripe as Element);
      // PatternFly Tooltip portals to the body after its entry delay; the
      // stripe's own fixed-position tooltip stays hidden inside the menu.
      await waitFor(() => expect(screen.getByText('production')).toBeInTheDocument());
      expect(screen.getByText('Categories:')).toBeInTheDocument();

      fireEvent.mouseLeave(stripe as Element);
    });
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
