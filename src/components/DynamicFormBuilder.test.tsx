import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { DynamicFormBuilder } from './DynamicFormBuilder';
import { operatorApi } from '../services/operatorApi';
import type { ScenarioField, ScenarioFormValues } from '../types/api';

vi.mock('../services/operatorApi');

function makeGroupField(variable: string, shortDesc: string, desc: string): ScenarioField {
  return { name: variable, short_description: shortDesc, description: desc, variable, type: 'group', required: false, secret: false } as ScenarioField;
}

function makeEnumField(
  variable: string,
  shortDesc: string,
  opts: { group?: string; mutually_excludes?: string; allowed_values?: string; default?: string; required?: boolean } = {},
): ScenarioField {
  return {
    name: variable, short_description: shortDesc, description: `Desc for ${variable}`, variable,
    type: 'enum', separator: ',', allowed_values: opts.allowed_values ?? 'a,b',
    default: opts.default, required: opts.required ?? false, secret: false,
    group: opts.group, mutually_excludes: opts.mutually_excludes,
  } as ScenarioField;
}

function makeStringField(variable: string, shortDesc: string): ScenarioField {
  return { name: variable, short_description: shortDesc, description: `Desc for ${variable}`, variable, type: 'string', required: false, secret: false } as ScenarioField;
}

function makeBooleanField(
  variable: string,
  shortDesc: string,
  opts: { mutually_excludes?: string; default?: string } = {},
): ScenarioField {
  return {
    name: variable, short_description: shortDesc, description: `Desc for ${variable}`,
    variable, type: 'boolean', required: false, secret: false,
    mutually_excludes: opts.mutually_excludes, default: opts.default,
  } as ScenarioField;
}

describe('DynamicFormBuilder', () => {
  it('keeps a regex default editable while offering namespace suggestions', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const field = { ...makeStringField('NAMESPACE', 'Target namespace'), default: 'openshift-.*' };

    render(
      <DynamicFormBuilder
        fields={[field]}
        values={{ NAMESPACE: 'openshift-.*' }}
        onChange={onChange}
        clusterOptions={{ NAMESPACE: { options: ['default', 'openshift-monitoring'], status: 'ready' } }}
      />,
    );

    expect(screen.getByRole('combobox', { name: 'Target namespace' })).toHaveValue('openshift-.*');
    await user.click(screen.getByRole('button', { name: 'Show Target namespace options' }));
    await user.click(screen.getByText('default'));
    expect(onChange).toHaveBeenCalledWith({ NAMESPACE: 'default' });
  });

  it('appends a selected node to a comma-separated node name field', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DynamicFormBuilder
        fields={[makeStringField('NODE_NAME', 'Node name')]}
        values={{ NODE_NAME: 'worker-1' }}
        onChange={onChange}
        clusterOptions={{ NODE_NAME: { options: ['worker-2'], status: 'ready', selectionMode: 'comma' } }}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Show Node name options' }));
    await user.click(screen.getByText('worker-2'));
    expect(onChange).toHaveBeenCalledWith({ NODE_NAME: 'worker-1,worker-2' });
  });

  describe('group rendering', () => {
    it('should render group headers with title and description', () => {
      const fields: ScenarioField[] = [
        makeGroupField('G1', 'My Group', 'Group description text'),
        makeEnumField('F1', 'Field 1', { group: 'G1' }),
      ];
      render(<DynamicFormBuilder fields={fields} values={{}} onChange={vi.fn()} />);
      expect(screen.getByText('My Group')).toBeInTheDocument();
      expect(screen.getByText('Group description text')).toBeInTheDocument();
    });

    it('should render grouped fields inside their group container', () => {
      const fields: ScenarioField[] = [
        makeGroupField('G1', 'Group A', 'Desc'),
        makeEnumField('F1', 'Field Inside Group', { group: 'G1' }),
      ];
      render(<DynamicFormBuilder fields={fields} values={{}} onChange={vi.fn()} />);
      expect(screen.getByText('Field Inside Group')).toBeInTheDocument();
    });

    it('should render ungrouped fields flat alongside groups', () => {
      const fields: ScenarioField[] = [
        makeStringField('UNGROUPED', 'Ungrouped Field'),
        makeGroupField('G1', 'Group A', 'Desc'),
        makeEnumField('F1', 'Grouped Field', { group: 'G1' }),
      ];
      render(<DynamicFormBuilder fields={fields} values={{}} onChange={vi.fn()} />);
      expect(screen.getByText('Ungrouped Field')).toBeInTheDocument();
      expect(screen.getByText('Grouped Field')).toBeInTheDocument();
    });
  });

  describe('group search', () => {
    it('should filter fields by search input', async () => {
      const user = userEvent.setup();
      const fields: ScenarioField[] = [
        makeGroupField('G1', 'Group', 'Desc'),
        makeEnumField('ALPHA', 'Alpha Field', { group: 'G1' }),
        makeEnumField('BETA', 'Beta Field', { group: 'G1' }),
        makeEnumField('GAMMA', 'Gamma Field', { group: 'G1' }),
      ];
      render(<DynamicFormBuilder fields={fields} values={{}} onChange={vi.fn()} />);

      expect(screen.getByText('Alpha Field')).toBeInTheDocument();
      expect(screen.getByText('Beta Field')).toBeInTheDocument();
      expect(screen.getByText('Gamma Field')).toBeInTheDocument();

      const searchInput = screen.getByPlaceholderText('Filter fields...');
      await user.type(searchInput, 'beta');

      expect(screen.queryByText('Alpha Field')).not.toBeInTheDocument();
      expect(screen.getByText('Beta Field')).toBeInTheDocument();
      expect(screen.queryByText('Gamma Field')).not.toBeInTheDocument();
    });

    it('should show empty message when search matches nothing', async () => {
      const user = userEvent.setup();
      const fields: ScenarioField[] = [
        makeGroupField('G1', 'Group', 'Desc'),
        makeEnumField('F1', 'Field 1', { group: 'G1' }),
      ];
      render(<DynamicFormBuilder fields={fields} values={{}} onChange={vi.fn()} />);

      const searchInput = screen.getByPlaceholderText('Filter fields...');
      await user.type(searchInput, 'zzzzz');

      expect(screen.getByText('No fields match your search.')).toBeInTheDocument();
    });
  });

  describe('mutually_excludes', () => {
    it('should disable excluded field when boolean enum is true', () => {
      const fields: ScenarioField[] = [
        makeEnumField('PROXY', 'Proxy', { allowed_values: 'true,false', mutually_excludes: 'SECRET' }),
        makeEnumField('SECRET', 'Secret', { mutually_excludes: 'PROXY' }),
      ];
      const values: ScenarioFormValues = { PROXY: 'true', SECRET: 'a' };
      render(<DynamicFormBuilder fields={fields} values={values} onChange={vi.fn()} />);

      const secretSelect = screen.getByRole('combobox', { name: /Secret/i });
      expect(secretSelect).toBeDisabled();
    });

    it('should not disable excluded field when boolean enum is false', () => {
      const fields: ScenarioField[] = [
        makeEnumField('PROXY', 'Proxy', { allowed_values: 'true,false', mutually_excludes: 'SECRET' }),
        makeEnumField('SECRET', 'Secret', { mutually_excludes: 'PROXY' }),
      ];
      const values: ScenarioFormValues = { PROXY: 'false', SECRET: 'a' };
      render(<DynamicFormBuilder fields={fields} values={values} onChange={vi.fn()} />);

      const secretSelect = screen.getByRole('combobox', { name: /Secret/i });
      expect(secretSelect).not.toBeDisabled();
    });

    it('should handle allowed_values with whitespace (e.g. "true, false")', () => {
      const fields: ScenarioField[] = [
        makeEnumField('PROXY', 'Proxy', { allowed_values: 'true, false', mutually_excludes: 'SECRET' }),
        makeEnumField('SECRET', 'Secret', { mutually_excludes: 'PROXY' }),
      ];
      const values: ScenarioFormValues = { PROXY: 'true', SECRET: 'a' };
      render(<DynamicFormBuilder fields={fields} values={values} onChange={vi.fn()} />);

      const secretSelect = screen.getByRole('combobox', { name: /Secret/i });
      expect(secretSelect).toBeDisabled();
    });

    it('should handle allowed_values with reversed order (e.g. "false,true")', () => {
      const fields: ScenarioField[] = [
        makeEnumField('PROXY', 'Proxy', { allowed_values: 'false,true', mutually_excludes: 'SECRET' }),
        makeEnumField('SECRET', 'Secret', { mutually_excludes: 'PROXY' }),
      ];
      const values: ScenarioFormValues = { PROXY: 'true', SECRET: 'a' };
      render(<DynamicFormBuilder fields={fields} values={values} onChange={vi.fn()} />);

      const secretSelect = screen.getByRole('combobox', { name: /Secret/i });
      expect(secretSelect).toBeDisabled();
    });

    it('should use default value for mutual exclusion when no explicit value', () => {
      const fields: ScenarioField[] = [
        makeEnumField('PROXY', 'Proxy', { allowed_values: 'true,false', default: 'true', mutually_excludes: 'SECRET' }),
        makeEnumField('SECRET', 'Secret', { mutually_excludes: 'PROXY' }),
      ];
      render(<DynamicFormBuilder fields={fields} values={{}} onChange={vi.fn()} />);

      const secretSelect = screen.getByRole('combobox', { name: /Secret/i });
      expect(secretSelect).toBeDisabled();
    });

    it('should reset excluded field value when exclusion activates', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const fields: ScenarioField[] = [
        makeEnumField('PROXY', 'Proxy', { allowed_values: 'true,false', default: 'false', mutually_excludes: 'SECRET' }),
        makeEnumField('SECRET', 'Secret', { allowed_values: 'app-mgr,workmgr', default: 'app-mgr', mutually_excludes: 'PROXY' }),
      ];
      const values: ScenarioFormValues = { PROXY: 'false', SECRET: 'workmgr' };
      render(<DynamicFormBuilder fields={fields} values={values} onChange={onChange} />);

      const proxyToggle = screen.getByRole('checkbox', { name: /False/i });
      await user.click(proxyToggle);

      const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
      expect(lastCall.PROXY).toBe('true');
      expect(lastCall.SECRET).toBe('app-mgr');
    });

    it('should render boolean enum as a Switch toggle', () => {
      const fields: ScenarioField[] = [
        makeEnumField('TOGGLE', 'My Toggle', { allowed_values: 'true,false', default: 'false' }),
      ];
      render(<DynamicFormBuilder fields={fields} values={{}} onChange={vi.fn()} />);

      expect(screen.getByRole('checkbox', { name: /False/i })).toBeInTheDocument();
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    });
  });

  describe('boolean type mutually_excludes', () => {
    it('should disable excluded field when boolean toggle is on', () => {
      const fields: ScenarioField[] = [
        makeBooleanField('ENABLE', 'Enable Feature', { mutually_excludes: 'TARGET' }),
        makeEnumField('TARGET', 'Target Setting'),
      ];
      const values: ScenarioFormValues = { ENABLE: true, TARGET: 'a' };
      render(<DynamicFormBuilder fields={fields} values={values} onChange={vi.fn()} />);

      const targetSelect = screen.getByRole('combobox', { name: /Target Setting/i });
      expect(targetSelect).toBeDisabled();
    });

    it('should not disable excluded field when boolean toggle is off', () => {
      const fields: ScenarioField[] = [
        makeBooleanField('ENABLE', 'Enable Feature', { mutually_excludes: 'TARGET' }),
        makeEnumField('TARGET', 'Target Setting'),
      ];
      const values: ScenarioFormValues = { ENABLE: false, TARGET: 'a' };
      render(<DynamicFormBuilder fields={fields} values={values} onChange={vi.fn()} />);

      const targetSelect = screen.getByRole('combobox', { name: /Target Setting/i });
      expect(targetSelect).not.toBeDisabled();
    });

    it('should reset excluded field value when boolean toggle is turned on', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const fields: ScenarioField[] = [
        makeBooleanField('ENABLE', 'Enable Feature', { mutually_excludes: 'TARGET', default: 'false' }),
        makeEnumField('TARGET', 'Target Setting', { allowed_values: 'a,b', default: 'a' }),
      ];
      const values: ScenarioFormValues = { ENABLE: false, TARGET: 'b' };
      render(<DynamicFormBuilder fields={fields} values={values} onChange={onChange} />);

      const toggle = screen.getByRole('checkbox', { name: /False/i });
      await user.click(toggle);

      const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
      expect(lastCall.ENABLE).toBe(true);
      expect(lastCall.TARGET).toBe('a');
    });

    it('should render boolean field as a Switch toggle', () => {
      const fields: ScenarioField[] = [
        makeBooleanField('FLAG', 'My Flag'),
      ];
      render(<DynamicFormBuilder fields={fields} values={{}} onChange={vi.fn()} />);

      expect(screen.getByRole('checkbox', { name: /False/i })).toBeInTheDocument();
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    });
  });

  describe('group fields excluded from form values', () => {
    it('should not include group fields in onChange initial values', () => {
      const onChange = vi.fn();
      const fields: ScenarioField[] = [
        makeGroupField('G1', 'Group', 'Desc'),
        makeEnumField('F1', 'Field 1', { group: 'G1', default: 'a' }),
      ];
      render(<DynamicFormBuilder fields={fields} values={{}} onChange={onChange} />);

      const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
      expect(lastCall).not.toHaveProperty('G1');
      expect(lastCall.F1).toBe('a');
    });
  });

  describe('server-injected credential fields', () => {
    it('shows masked placeholder on disabled cloud credential fields', () => {
      const fields: ScenarioField[] = [
        {
          name: 'ibmc-url',
          variable: 'IBMC_URL',
          short_description: 'IBM Cloud URL',
          description: 'IBM Cloud URL',
          type: 'string',
          required: false,
          secret: false,
          default: '',
        } as ScenarioField,
        {
          name: 'ibmc-api-key',
          variable: 'IBMC_APIKEY',
          short_description: 'IBM Cloud API key',
          description: 'IBM Cloud API Key',
          type: 'string',
          required: false,
          secret: true,
          default: '',
        } as ScenarioField,
      ];

      render(
        <DynamicFormBuilder
          fields={fields}
          values={{}}
          onChange={vi.fn()}
          disabledFields={['IBMC_URL', 'IBMC_APIKEY']}
        />
      );

      expect(screen.getAllByPlaceholderText('••••••••')).toHaveLength(2);
    });
  });

  describe('managed file fields', () => {
    it('renders a managed-file dropdown instead of a local upload', async () => {
      vi.mocked(operatorApi.getAvailableFiles).mockResolvedValue({ files: [] });

      const field = {
        name: 'alerts-path',
        variable: 'ALERTS_PATH',
        short_description: 'Alerts path',
        description: 'Alerts profile',
        type: 'file',
        required: false,
        secret: false,
        default: 'config/alerts.yaml',
        mount_path: '/home/krkn/alerts.yaml',
      } as ScenarioField;

      render(<DynamicFormBuilder fields={[field]} values={{}} onChange={vi.fn()} />);

      await waitFor(() => {
        expect(operatorApi.getAvailableFiles).toHaveBeenCalled();
      });
      expect(screen.getByText('Use default (config/alerts.yaml)')).toBeInTheDocument();
      expect(screen.queryByText(/Drag a file here, or click to select a file/i)).not.toBeInTheDocument();
    });
  });
});
