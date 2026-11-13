import { NextRequest, NextResponse } from 'next/server';
import {
  DEFAULT_FACTS,
  DEFAULT_RULES,
  DEFAULT_INITIAL_FACT_IDS,
  DEFAULT_TARGET_GOAL_ID,
} from '@/lib/engine/knowledge-base';
import {
  runMixedChaining,
  runForwardChaining,
  runBackwardChaining,
  compareStrategies,
  analyzeEpistemicBoundaries,
} from '@/lib/engine/inference-engine';
import { InferenceEngineInput, InferenceResult } from '@/lib/engine/types';

/**
 * POST /api/infer
 * Stateless inference endpoint executing Forward, Backward, or Mixed Chaining.
 * Computes reasoning steps, sub-goal decomposition tree, negative proof diagnostics,
 * multi-strategy algorithmic metrics, and epistemic boundary checks.
 */
export async function POST(request: NextRequest) {
  try {
    const body: InferenceEngineInput = await request.json();

    const {
      facts = DEFAULT_FACTS,
      rules = DEFAULT_RULES,
      initialFactIds = DEFAULT_INITIAL_FACT_IDS,
      targetGoalId = DEFAULT_TARGET_GOAL_ID,
      strategy = 'mixed',
    } = body;

    let result: InferenceResult;

    switch (strategy) {
      case 'forward':
        result = runForwardChaining(facts, rules, initialFactIds, targetGoalId, false);
        break;
      case 'backward':
        result = runBackwardChaining(facts, rules, initialFactIds, [], targetGoalId);
        break;
      case 'mixed':
      default:
        result = runMixedChaining(facts, rules, initialFactIds, targetGoalId);
        break;
    }

    const comparison = compareStrategies(facts, rules, initialFactIds, targetGoalId);
    const epistemic = analyzeEpistemicBoundaries(facts, rules, initialFactIds, result);

    return NextResponse.json({
      success: result.success,
      strategy: result.strategy,
      targetGoalId: result.targetGoalId,
      result,
      comparison,
      epistemic,
      // Direct access fields for flexible client consumption
      steps: result.steps,
      subGoalTree: result.subGoalTree,
      finalWorkingMemory: result.finalWorkingMemory,
      forwardDeducedFacts: result.forwardDeducedFacts,
      backwardProvenFacts: result.backwardProvenFacts,
      failedFacts: result.failedFacts,
      negativeProof: result.negativeProof,
      metrics: result.metrics,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown inference error',
      },
      { status: 400 }
    );
  }
}

/**
 * GET /api/infer
 * Returns nominal baseline inference results for quick health check or inspection
 */
export async function GET() {
  const result = runMixedChaining(
    DEFAULT_FACTS,
    DEFAULT_RULES,
    DEFAULT_INITIAL_FACT_IDS,
    DEFAULT_TARGET_GOAL_ID
  );
  const comparison = compareStrategies(
    DEFAULT_FACTS,
    DEFAULT_RULES,
    DEFAULT_INITIAL_FACT_IDS,
    DEFAULT_TARGET_GOAL_ID
  );
  const epistemic = analyzeEpistemicBoundaries(
    DEFAULT_FACTS,
    DEFAULT_RULES,
    DEFAULT_INITIAL_FACT_IDS,
    result
  );

  return NextResponse.json({
    success: result.success,
    strategy: result.strategy,
    targetGoalId: result.targetGoalId,
    result,
    comparison,
    epistemic,
  });
}
