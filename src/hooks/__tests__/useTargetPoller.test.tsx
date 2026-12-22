import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppContext } from '../../context/AppContext';
import { operatorApi } from '../../services/operatorApi';
import type { AppState, ClustersResponse } from '../../types/api';
import { useTargetPoller } from '../useTargetPoller';

vi.mock('../../services/operatorApi', () => ({
  operatorApi: { getClusters: vi.fn() },
}));

function Poller() {
  useTargetPoller();
  return null;
}

function renderClusterLoading() {
  const dispatch = vi.fn();
  const state = { phase: 'selecting_clusters', uuid: 'replay-target', clusters: null } as AppState;
  return {
    dispatch,
    ...render(<AppContext.Provider value={{ state, dispatch }}><Poller /></AppContext.Provider>),
  };
}

describe('useTargetPoller cluster cancellation', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it('removes a queued cluster retry when the user leaves', async () => {
    vi.useFakeTimers();
    vi.mocked(operatorApi.getClusters).mockRejectedValueOnce(new Error('Not ready'));
    const { unmount } = renderClusterLoading();
    await act(async () => { await Promise.resolve(); });
    expect(vi.getTimerCount()).toBe(1);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(2000);
    expect(operatorApi.getClusters).toHaveBeenCalledOnce();
  });

  it('aborts the pending cluster request and ignores data that still arrives', async () => {
    let reportClusters!: (value: ClustersResponse) => void;
    vi.mocked(operatorApi.getClusters).mockReturnValueOnce(
      new Promise(resolve => { reportClusters = resolve; }),
    );
    const { dispatch, unmount } = renderClusterLoading();
    const signal = vi.mocked(operatorApi.getClusters).mock.calls[0][1]?.signal;

    unmount();
    expect(signal?.aborted).toBe(true);
    await act(async () => { reportClusters({ targetData: {}, status: 'completed' }); });
    expect(dispatch).not.toHaveBeenCalled();
  });
});
