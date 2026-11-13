import {
  FactDefinition,
  InferenceStrategy,
  ReasoningStep,
} from './types';

export type DecisionTone = 'proven' | 'evaluating' | 'hold' | 'unproven';

export interface OperationalVerdict {
  headline: string;
  detail: string;
  tone: DecisionTone;
  strategyDirection: string;
  activePhaseHint: string | null;
}

const STRATEGY_DIRECTIONS: Record<InferenceStrategy, string> = {
  mixed: '1. Forward Sensors → 2. Backward Goal',
  forward: 'Data-Driven: Sensors → All Rules',
  backward: 'Goal-Driven: Target ← Premises',
};

/**
 * Translates logical inference state into an actionable maintenance triage decision
 * so both operators and reviewers can immediately see the practical outcome.
 */
export function deriveOperationalVerdict({
  targetGoalId,
  facts,
  strategy,
  isGoalProven,
  isEvaluating,
  workingFactIds,
  currentStep,
}: {
  targetGoalId: string;
  facts: FactDefinition[];
  strategy: InferenceStrategy;
  isGoalProven: boolean;
  isEvaluating: boolean;
  workingFactIds: string[];
  currentStep?: ReasoningStep;
}): OperationalVerdict {
  const goalLabel =
    facts.find((f) => f.id === targetGoalId)?.label ?? targetGoalId;
  const strategyDirection = STRATEGY_DIRECTIONS[strategy];

  let activePhaseHint: string | null = null;
  if (currentStep) {
    if (strategy === 'mixed') {
      activePhaseHint =
        currentStep.phase === 'forward_immediate'
          ? 'Phase 1 · Forward Sensor Abstraction'
          : 'Phase 2 · Backward Goal Check';
    } else if (strategy === 'forward') {
      activePhaseHint = 'Forward Propagation';
    } else {
      activePhaseHint = 'Backward Sub-Goal Search';
    }
  }

  if (isEvaluating) {
    return {
      headline: `Evaluating: ${goalLabel}...`,
      detail: 'Stepping through the knowledge base to verify required conditions.',
      tone: 'evaluating',
      strategyDirection,
      activePhaseHint,
    };
  }

  if (targetGoalId === 'priority_intervention') {
    if (isGoalProven) {
      return {
        headline: 'Action: Dispatch Maintenance Technician',
        detail:
          'Probable failure on critical Line A is confirmed and an on-shift technician is available.',
        tone: 'proven',
        strategyDirection,
        activePhaseHint,
      };
    }

    if (
      workingFactIds.includes('high_priority') &&
      !workingFactIds.includes('technician_available')
    ) {
      return {
        headline: 'Hold: High Priority — No Technician Available',
        detail:
          'Failure risk on critical Line A is proven (R2), but dispatch (R3) is blocked until crew is available.',
        tone: 'hold',
        strategyDirection,
        activePhaseHint,
      };
    }

    return {
      headline: 'No Dispatch Required',
      detail:
        'Conditions for an urgent Line A intervention are not satisfied under current sensors.',
      tone: 'unproven',
      strategyDirection,
      activePhaseHint,
    };
  }

  if (targetGoalId === 'cooling_failure') {
    if (isGoalProven) {
      return {
        headline: 'Alert: Cooling Loop Failure Detected',
        detail:
          'High temperature (> 85°C) combined with low hydraulic pressure (< 3.0 bar) confirms R5.',
        tone: 'proven',
        strategyDirection,
        activePhaseHint,
      };
    }

    if (workingFactIds.includes('normal_pressure')) {
      return {
        headline: 'Cleared: No Cooling Failure (Pressure Normal)',
        detail:
          'Overheating alone does not prove a cooling fault — normal pressure (4.5–5.5 bar) blocks R5.',
        tone: 'unproven',
        strategyDirection,
        activePhaseHint,
      };
    }

    return {
      headline: 'Unconfirmed: Cooling Failure Not Proven',
      detail:
        'Both high temperature and low pressure are required to confirm a cooling loop failure.',
      tone: 'unproven',
      strategyDirection,
      activePhaseHint,
    };
  }

  if (isGoalProven) {
    return {
      headline: `Confirmed: ${goalLabel}`,
      detail: 'All required rule premises were verified in working memory.',
      tone: 'proven',
      strategyDirection,
      activePhaseHint,
    };
  }

  return {
    headline: `Not Triggered: ${goalLabel}`,
    detail: 'One or more required rule conditions are missing in current facts.',
    tone: 'unproven',
    strategyDirection,
    activePhaseHint,
  };
}
