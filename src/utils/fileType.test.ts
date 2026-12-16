import { describe, expect, it } from 'vitest';
import { displayedFileType, isValidFileType, normalizeFileType } from './fileType';

describe('normalizeFileType', () => {
  it.each([
    { input: 'alerts', expected: 'alerts' },
    { input: '  Metrics  ', expected: 'metrics' },
    { input: 'Kube Config', expected: 'kube-config' },
    { input: 'alerts/prod', expected: 'alerts-prod' },
    { input: '--alerts--', expected: 'alerts' },
    { input: 'a'.repeat(70), expected: 'a'.repeat(63) },
  ])('normalizes $input to $expected', ({ input, expected }) => {
    expect(normalizeFileType(input)).toBe(expected);
  });
});

describe('isValidFileType', () => {
  it.each([
    { input: '', expected: true, name: 'empty (untyped)' },
    { input: '   ', expected: true, name: 'blank (untyped)' },
    { input: 'alerts', expected: true, name: 'simple name' },
    { input: 'Kube Config', expected: true, name: 'normalizable text' },
    { input: '!!!', expected: false, name: 'no letters or numbers' },
    { input: ' -_- ', expected: false, name: 'punctuation only' },
  ])('$name is $expected', ({ input, expected }) => {
    expect(isValidFileType(input)).toBe(expected);
  });
});

describe('displayedFileType', () => {
  it('prefers the user-entered type over the file purpose', () => {
    expect(displayedFileType({ fileType: 'alerts', filePurpose: 'workflow-template' }))
      .toEqual({ text: 'alerts', color: 'cyan' });
  });

  it('falls back to a purpose-derived type so workflow files show one everywhere', () => {
    expect(displayedFileType({ filePurpose: 'workflow-template' }))
      .toEqual({ text: 'workflow', color: 'purple' });
    expect(displayedFileType({ filePurpose: 'resiliency-score' }))
      .toEqual({ text: 'resiliency', color: 'green' });
  });

  it('returns undefined for untyped plain files', () => {
    expect(displayedFileType({})).toBeUndefined();
    expect(displayedFileType({ filePurpose: 'file' })).toBeUndefined();
  });
});
