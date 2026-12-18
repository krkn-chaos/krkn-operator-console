import type { ClusterResiliencyScore, GraphClusterScore } from '../types/api';
import type { ResiliencyScoreResponse } from '../types/api';

/**
 * Historical fallback for the resiliency alerts mount path.
 *
 * New graph runs resolve the path from the scenario's ALERTS_PATH file field
 * (see utils/resiliencyAlertsMountPath). This constant is only used
 * when displaying or replaying a run saved before that path was recorded on
 * the graph-run spec.
 */
export const DEFAULT_RESILIENCY_MOUNT_PATH = '/etc/krkn/alerts.yaml';

/**
 * 5-level color gradient based on score/baseline ratio.
 * Shared across all resiliency score displays for consistency.
 */
export function getScoreColor(score: number, baseline: number): string {
  if (baseline <= 0) return '#17a2b8';
  const ratio = score / baseline;
  if (ratio >= 1.0) return '#28a745';
  if (ratio >= 0.95) return '#5cb85c';
  if (ratio >= 0.9) return '#ffc107';
  if (ratio >= 0.8) return '#fd7e14';
  return '#dc3545';
}

export function getScoreLevel(score: number, baseline: number): { label: string; description: string } {
  if (baseline <= 0) return { label: 'No Baseline', description: 'No baseline configured' };
  const ratio = score / baseline;
  const pct = (ratio * 100).toFixed(1);
  if (ratio >= 1.0) return { label: 'Excellent', description: `${pct}% of baseline — meets or exceeds the target` };
  if (ratio >= 0.95) return { label: 'Good', description: `${pct}% of baseline — within 5% of target` };
  if (ratio >= 0.9) return { label: 'Warning', description: `${pct}% of baseline — 5-10% below target` };
  if (ratio >= 0.8) return { label: 'Poor', description: `${pct}% of baseline — 10-20% below target` };
  return { label: 'Critical', description: `${pct}% of baseline — more than 20% below target` };
}

export function formatScore(score: number): string {
  return score.toFixed(1);
}

/** Sentinel value: backend sends calculated = -1 while score is still being computed */
export const SCORE_CALCULATING = -1;

/** True if any cluster score is still being calculated (sentinel value -1) */
export function isScoreCalculating(scores: GraphClusterScore[]): boolean {
  return scores.some(cs => cs.calculated === SCORE_CALCULATING);
}

/**
 * True if every cluster score is marked "not-applicable": the graph contained
 * only trigger nodes, which never produce resiliency reports, so there is
 * nothing to score.
 */
export function isScoreNotApplicable(scores: GraphClusterScore[]): boolean {
  return scores.length > 0 && scores.every(cs => cs.status === 'not-applicable');
}

export function allClustersPassed(scores: GraphClusterScore[]): boolean {
  return scores.every(cs => cs.status === 'pass');
}

export function toGraphClusterScores(scores: ClusterResiliencyScore[], baseline?: number): GraphClusterScore[] {
  return scores.map(cs => ({
    clusterName: cs.clusterName,
    calculated: cs.score,
    ...(baseline !== undefined ? { baseline } : {}),
    status: cs.status === 'error' ? 'error' as const
      : baseline === undefined ? 'no-baseline' as const
        : cs.score >= baseline ? 'pass' as const : 'fail' as const,
    ...(cs.status === 'error' && cs.message !== undefined ? { message: cs.message } : {}),
  }));
}

export function calculateNodeScoreAverage(scores: ClusterResiliencyScore[]): number {
  if (!scores || scores.length === 0) return 0;
  return scores.reduce((sum, cs) => sum + cs.score, 0) / scores.length;
}

export function aggregateResiliencyScores(
  scores: GraphClusterScore[],
  explicitBaseline?: number,
): ResiliencyScoreResponse {
  const avg = scores.reduce((sum, s) => sum + s.calculated, 0) / scores.length;
  const baseline = explicitBaseline ?? scores[0]?.baseline;

  // Trigger-only graphs have nothing to score; report that instead of a
  // misleading 0-score pass/fail comparison.
  if (isScoreNotApplicable(scores)) {
    return {
      calculated: avg,
      baseline,
      status: 'not-applicable',
      message: scores.map(s => `${s.clusterName}: ${s.message ?? s.status}`).join(', '),
    };
  }

  const hasFail = scores.some(s => s.status === 'fail');
  const hasNoBaseline =
    baseline == null ||
    baseline <= 0 ||
    scores.some(s => s.status === 'no-baseline');

  let status: ResiliencyScoreResponse['status'];
  if (hasFail) status = 'fail';
  else if (hasNoBaseline) status = 'no-baseline';
  else status = 'pass';

  return {
    calculated: avg,
    baseline,
    status,
    message: scores.map(s => `${s.clusterName}: ${s.calculated}`).join(', '),
  };
}
