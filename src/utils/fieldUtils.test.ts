import { describe, expect, it } from 'vitest';
import { getManagedFileDisplayValue } from './fieldUtils';

describe('getManagedFileDisplayValue', () => {
  const availableFiles = [
    { fileId: 'alerts-file', fileName: 'my-alerts.yaml' },
    { fileId: 'metrics-file', fileName: 'my-metrics.yaml' },
  ];

  it('resolves a selected fileId to its file name', () => {
    expect(getManagedFileDisplayValue('alerts-file', availableFiles)).toBe('my-alerts.yaml');
  });

  it('falls back to the raw value when the fileId is unknown', () => {
    expect(getManagedFileDisplayValue('deleted-file', availableFiles)).toBe('deleted-file');
  });

  it('passes non-string values through unchanged', () => {
    expect(getManagedFileDisplayValue(undefined, availableFiles)).toBeUndefined();
    expect(getManagedFileDisplayValue(null, availableFiles)).toBeNull();
    expect(getManagedFileDisplayValue(42, availableFiles)).toBe(42);
  });

  it('passes an empty string through unchanged', () => {
    // "Use default" must display the schema default, not a file name.
    expect(getManagedFileDisplayValue('', availableFiles)).toBe('');
  });

  it('handles an empty catalog by falling back to the raw value', () => {
    expect(getManagedFileDisplayValue('alerts-file', [])).toBe('alerts-file');
  });
});
