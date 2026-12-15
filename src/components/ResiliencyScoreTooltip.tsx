/**
 * ResiliencyScoreTooltip Component
 *
 * Shared component for displaying resiliency scores with a tooltip showing
 * per-cluster breakdown. Handles three display states:
 * - Calculating: spinning icon with "Calculating..." label
 * - No Baseline: blue info label when no valid baseline is configured
 * - Incomplete: unavailable clusters shown alongside calculated scores
 * - Normal: colored score label with tooltip showing overall + per-cluster scores
 *
 * @example
 * ```tsx
 * <ResiliencyScoreTooltip
 *   scores={item.resiliencyScores}
 *   baseline={item.resiliencyScoreBaseline}
 * />
 * ```
 */

import { Tooltip, Label } from '@patternfly/react-core';
import {
  SyncAltIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ExclamationCircleIcon,
  QuestionCircleIcon,
} from '@patternfly/react-icons';
import type { GraphClusterScore } from '../types/api';
import { getScoreColor, formatScore, isScoreCalculating, isScoreNotApplicable } from '../utils/resiliency';

/** Props for the ResiliencyScoreTooltip component */
export interface ResiliencyScoreTooltipProps {
  /** Per-cluster resiliency scores from the graph run */
  scores?: GraphClusterScore[];
  /** Explicit baseline from the run configuration (takes precedence over per-cluster baselines) */
  baseline?: number;
  /** Use the compact label treatment in dense summary rows */
  isCompact?: boolean;
  /** Optional class for styling the rendered label */
  labelClassName?: string;
  /** Use binary pass/fail colors for standalone scenario runs. */
  strictPassFail?: boolean;
  /** Distinguish an enabled run with no usable score from a run without scoring. */
  scoreEnabled?: boolean;
}

/** Info color used for no-baseline states */
const INFO_COLOR = '#17a2b8';

/**
 * Determine the PatternFly Label color and icon based on score/baseline ratio.
 * Used internally for the outer Label element.
 */
function getLabelDisplay(score: number, baseline: number): {
  color: 'green' | 'orange' | 'red';
  icon: React.ReactElement;
} {
  const ratio = score / baseline;
  if (ratio >= 0.95) return { color: 'green', icon: <CheckCircleIcon /> };
  if (ratio >= 0.8) return { color: 'orange', icon: <ExclamationTriangleIcon /> };
  return { color: 'red', icon: <ExclamationCircleIcon /> };
}

/**
 * Renders a per-cluster score breakdown list inside a tooltip.
 */
function PerClusterBreakdown({
  scores,
  effectiveBaseline,
  useInfoColor,
  strictPassFail,
}: {
  scores: GraphClusterScore[];
  effectiveBaseline: number;
  useInfoColor: boolean;
  strictPassFail: boolean;
}) {
  return (
    <div>
      <div style={{ fontWeight: 'bold', fontSize: '11px', marginBottom: '4px' }}>Per-Cluster:</div>
      {scores.map(cs => {
        const clusterColor = cs.status === 'error'
          ? 'var(--pf-v5-global--danger-color--100)'
          : useInfoColor
            ? INFO_COLOR
            : strictPassFail
              ? cs.status === 'fail' ? 'var(--pf-v5-global--danger-color--100)' : 'var(--pf-v5-global--success-color--100)'
              : getScoreColor(cs.calculated, cs.baseline ?? effectiveBaseline);
        return (
          <div key={cs.clusterName} style={{ marginBottom: '2px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '140px' }}>
                {cs.clusterName}
              </span>
              <span style={{ fontWeight: 'bold', fontSize: '11px', color: clusterColor }}>
                {cs.status === 'error' ? 'Unavailable' : formatScore(cs.calculated)}
              </span>
            </div>
            {cs.status === 'error' && cs.message && (
              <div style={{ fontSize: '11px', color: clusterColor, overflowWrap: 'anywhere' }}>{cs.message}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Renders the score header inside a tooltip (colored box + title + subtitle).
 */
function ScoreHeader({
  avgScore,
  isMulti,
  borderColor,
  boxColor,
  title,
  subtitle,
}: {
  avgScore: number;
  isMulti: boolean;
  borderColor: string;
  boxColor: string;
  title: string;
  subtitle: React.ReactNode;
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '8px',
      marginBottom: '8px', paddingBottom: '6px',
      borderBottom: `2px solid ${borderColor}`,
    }}>
      <div style={{
        width: '28px', height: '28px', borderRadius: '6px',
        backgroundColor: boxColor, color: 'white',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontWeight: 'bold', fontSize: '11px',
      }}>
        {formatScore(avgScore)}
      </div>
      <div>
        <div style={{ fontWeight: 'bold', fontSize: '13px' }}>
          {title}{isMulti ? ' (avg)' : ''}
        </div>
        <div style={{ fontSize: '11px' }}>
          {subtitle}
        </div>
      </div>
    </div>
  );
}

/**
 * ResiliencyScoreTooltip renders a PatternFly Label wrapped in a Tooltip
 * showing resiliency score details.
 *
 * Display modes:
 * 1. **N/A** - No scores available (grey label)
 * 2. **Calculating** - Scores being computed (grey label with spinning icon)
 * 3. **No Baseline** - No valid baseline configured or any cluster has 'no-baseline' status (blue label)
 * 4. **Incomplete** - Available score with extraction failures (red label)
 * 5. **Normal** - Score with color based on ratio to baseline (green/orange/red label)
 */
export function ResiliencyScoreTooltip({
  scores,
  baseline: explicitBaseline,
  isCompact = false,
  labelClassName,
  strictPassFail = false,
  scoreEnabled = false,
}: ResiliencyScoreTooltipProps) {
  // No scores available
  if (!scores || scores.length === 0) {
    return (
      <Tooltip content={scoreEnabled ? 'Resiliency score unavailable for this run' : 'Resiliency score not enabled for this run'}>
        <Label className={labelClassName} isCompact={isCompact} color="grey">{scoreEnabled ? 'Unavailable' : 'N/A'}</Label>
      </Tooltip>
    );
  }

  // Still calculating
  if (isScoreCalculating(scores)) {
    return (
      <Tooltip content="Score calculation in progress...">
        <Label className={labelClassName} isCompact={isCompact} color="grey" icon={<SyncAltIcon className="pf-m-spin" />}>
          Calculating...
        </Label>
      </Tooltip>
    );
  }

  // Nothing to score: the graph contained only trigger nodes, which never
  // produce resiliency reports.
  if (isScoreNotApplicable(scores)) {
    return (
      <Tooltip
        content={
          <div style={{ maxWidth: '260px' }}>
            <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: '4px' }}>Resiliency Score: N/A</div>
            <div style={{ fontSize: '11px' }}>
              {scores[0]?.message ?? 'Resiliency scoring is not applicable: the graph contains only trigger nodes.'}
            </div>
          </div>
        }
      >
        <Label className={labelClassName} isCompact={isCompact} color="grey" icon={<QuestionCircleIcon />}>
          N/A
        </Label>
      </Tooltip>
    );
  }

  const calculatedScores = scores.filter(cs => cs.status !== 'error');
  const hasErrors = calculatedScores.length !== scores.length;
  if (calculatedScores.length === 0) {
    return (
      <Tooltip content={<div style={{ maxWidth: '260px' }}><PerClusterBreakdown scores={scores} effectiveBaseline={explicitBaseline ?? 0} useInfoColor strictPassFail={strictPassFail} /></div>}>
        <Label className={labelClassName} isCompact={isCompact} color="grey">Unavailable</Label>
      </Tooltip>
    );
  }

  const avgScore = calculatedScores.reduce((sum, cs) => sum + cs.calculated, 0) / calculatedScores.length;
  const isMulti = calculatedScores.length > 1;
  const showBreakdown = scores.length > 1;

  // Determine effective baseline
  const baseline = explicitBaseline ?? scores[0]?.baseline;
  const hasNoBaseline =
    baseline == null ||
    (strictPassFail ? baseline < 0 : baseline <= 0) ||
    scores.some(cs => cs.status === 'no-baseline');

  // No valid baseline - show neutral info display
  if (hasNoBaseline) {
    return (
      <Tooltip
        content={
          <div style={{ maxWidth: '260px' }}>
            <ScoreHeader
              avgScore={avgScore}
              isMulti={isMulti}
              borderColor={INFO_COLOR}
              boxColor={INFO_COLOR}
              title="Score"
              subtitle={<span style={{ color: INFO_COLOR }}>No Baseline</span>}
            />
            {showBreakdown && (
              <PerClusterBreakdown
                scores={scores}
                effectiveBaseline={0}
                useInfoColor
                strictPassFail={strictPassFail}
              />
            )}
          </div>
        }
      >
        <Label className={labelClassName} isCompact={isCompact} color="blue">
          {formatScore(avgScore)}{isMulti ? ' (avg)' : ''} - No Baseline
        </Label>
      </Tooltip>
    );
  }

  // Normal display with valid baseline
  const failed = scores.some(cs => cs.status === 'fail' || cs.status === 'error');
  const scoreColor = hasErrors
    ? 'var(--pf-v5-global--danger-color--100)'
    : strictPassFail
      ? failed ? 'var(--pf-v5-global--danger-color--100)' : 'var(--pf-v5-global--success-color--100)'
      : getScoreColor(avgScore, baseline);
  const labelDisplay = hasErrors
    ? { color: 'red' as const, icon: <ExclamationCircleIcon /> }
    : strictPassFail
      ? failed
        ? { color: 'red' as const, icon: <ExclamationCircleIcon /> }
        : { color: 'green' as const, icon: <CheckCircleIcon /> }
      : getLabelDisplay(avgScore, baseline);

  return (
    <Tooltip
      content={
        <div style={{ maxWidth: '260px' }}>
          <ScoreHeader
            avgScore={avgScore}
            isMulti={isMulti}
            borderColor={scoreColor}
            boxColor={scoreColor}
            title={hasErrors ? 'Available Score' : 'Overall Score'}
            subtitle={<>Baseline: {formatScore(baseline)}</>}
          />
          {showBreakdown && (
            <PerClusterBreakdown
              scores={scores}
              effectiveBaseline={baseline}
              useInfoColor={false}
              strictPassFail={strictPassFail}
            />
          )}
        </div>
      }
    >
      <Label className={labelClassName} isCompact={isCompact} color={labelDisplay.color} icon={labelDisplay.icon}>
        {formatScore(avgScore)}{isMulti ? ' (avg)' : ''}{hasErrors ? ' - Incomplete' : ''}
      </Label>
    </Tooltip>
  );
}
