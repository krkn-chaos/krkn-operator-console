import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { operatorApi } from '../operatorApi';
import type { ScenarioRunRequest } from '../../types/api';

const mockFetch = vi.fn();
const request: ScenarioRunRequest = {
  targetRequestId: 'target-001',
  targetClusters: { operator: ['cluster-1'] },
  scenario: { name: 'pod-scenarios', private: false },
  resiliencyScoreEnabled: true,
  resiliencyScoreBaseline: 0,
};

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 400 ? 'Bad Request' : 'OK',
    json: async () => body,
  };
}

describe('OperatorApi - scored scenario submissions', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('checks the capability for a zero baseline and preserves it in the POST', async () => {
    const created = { scenarioRunName: 'run-001', targetClusters: request.targetClusters, totalTargets: 1 };
    mockFetch.mockResolvedValueOnce(jsonResponse({ status: 'healthy', scenarioRunBaselineSupported: true }));
    mockFetch.mockResolvedValueOnce(jsonResponse(created));

    await expect(operatorApi.runScenario(request)).resolves.toEqual(created);

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/health');
    expect(mockFetch.mock.calls[0][1].method).toBeUndefined();
    expect(mockFetch.mock.calls[0][1].cache).toBe('no-store');
    expect(mockFetch.mock.calls[1][0]).toContain('/api/v1/scenarios/run');
    expect(mockFetch.mock.calls[1][1].method).toBe('POST');
    expect(JSON.parse(mockFetch.mock.calls[1][1].body)).toMatchObject({ resiliencyScoreBaseline: 0 });
  });

  it.each([
    { status: 'healthy' },
    { status: 'healthy', scenarioRunBaselineSupported: false },
  ])('does not submit when the operator lacks the capability', async (health) => {
    mockFetch.mockResolvedValueOnce(jsonResponse(health));

    await expect(operatorApi.runScenario(request)).rejects.toThrow(/score baselines.*retry.*no run was submitted/i);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('does not submit when the capability probe fails', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network unavailable'));

    await expect(operatorApi.runScenario(request)).rejects.toThrow(/score baselines.*retry.*no run was submitted/i);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('does not submit when the capability endpoint returns an error', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ message: 'Temporarily unavailable' }, 503));

    await expect(operatorApi.runScenario(request)).rejects.toThrow(/score baselines.*retry.*no run was submitted/i);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('asks for a retry if an older API pod rejects the POST during an upgrade', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ status: 'healthy', scenarioRunBaselineSupported: true }));
    mockFetch.mockResolvedValueOnce(jsonResponse({ message: 'Invalid request body' }, 400));

    await expect(operatorApi.runScenario(request)).rejects.toThrow(/scored run.*retry.*no run was submitted/i);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(JSON.parse(mockFetch.mock.calls[1][1].body)).toMatchObject({ resiliencyScoreBaseline: 0 });
  });

  it('preserves other validation errors after the capability check', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ status: 'healthy', scenarioRunBaselineSupported: true }));
    mockFetch.mockResolvedValueOnce(jsonResponse({ message: 'Invalid baseline' }, 400));

    await expect(operatorApi.runScenario(request)).rejects.toThrow('Invalid baseline');
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('submits an unscored run without a capability probe', async () => {
    const unscored = { ...request, resiliencyScoreEnabled: false, resiliencyScoreBaseline: undefined };
    mockFetch.mockResolvedValueOnce(jsonResponse({ scenarioRunName: 'run-002' }));

    await operatorApi.runScenario(unscored);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0][0]).toContain('/api/v1/scenarios/run');
    expect(JSON.parse(mockFetch.mock.calls[0][1].body)).not.toHaveProperty('resiliencyScoreBaseline');
  });
});
