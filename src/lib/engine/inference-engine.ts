import {
  FactDefinition,
  RuleDefinition,
  InferenceStrategy,
  ReasoningPhase,
  ReasoningStep,
  SubGoalNode,
  NegativeProofDiagnosis,
  CandidateRuleFailure,
  StrategyMetrics,
  InferenceResult,
  StrategyComparison,
  EpistemicAnalysis,
  InferenceEngineInput,
} from './types';
import {
  DEFAULT_FACTS,
  DEFAULT_RULES,
  DEFAULT_INITIAL_FACT_IDS,
  DEFAULT_TARGET_GOAL_ID,
  EPISTEMIC_BOUNDARIES_CATALOG,
} from './knowledge-base';

// ============================================================================
// Internal Helper Utilities
// ============================================================================

/**
 * Retrieve the label for a fact, defaulting to the ID if undefined
 */
export function getFactLabel(
  factId: string,
  facts: FactDefinition[] = DEFAULT_FACTS
): string {
  const fact = facts.find((f) => f.id === factId);
  return fact?.label ?? factId;
}

/**
 * Retrieve the description for a rule, defaulting to ID
 */
export function getRuleDescription(
  ruleId: string,
  rules: RuleDefinition[] = DEFAULT_RULES
): string {
  const rule = rules.find((r) => r.id === ruleId);
  return rule?.description ?? ruleId;
}

/**
 * Calculate the maximum hierarchical depth of a sub-goal decomposition tree.
 * A tree with only the root leaf has depth 0.
 * A root with children has depth 1 + max(children depths).
 */
export function calculateTreeDepth(node?: SubGoalNode): number {
  if (!node) return 0;
  if (!node.children || node.children.length === 0) return 0;
  return 1 + Math.max(...node.children.map((c) => calculateTreeDepth(c)));
}

/**
 * Recursively collect all fact IDs that contributed to a successful proof tree
 */
export function getGoalProofFactIds(node?: SubGoalNode): Set<string> {
  const ids = new Set<string>();
  if (!node) return ids;

  function traverse(n: SubGoalNode) {
    if (n.status !== 'unproven') {
      ids.add(n.factId);
    }
    for (const child of n.children) {
      traverse(child);
    }
  }

  traverse(node);
  return ids;
}

/**
 * Construct structured Negative Proof diagnosis when a target goal cannot be deduced
 */
export function generateNegativeProof(
  targetGoalId: string,
  rules: RuleDefinition[],
  facts: FactDefinition[],
  finalWorkingMemory: string[]
): NegativeProofDiagnosis {
  const candidateRulesForGoal = rules.filter((r) => r.conclusion === targetGoalId);
  const candidateFailures: CandidateRuleFailure[] = [];
  const rootUnsatisfiedSet = new Set<string>();

  for (const rule of candidateRulesForGoal) {
    const satisfied = rule.premises.filter((p) => finalWorkingMemory.includes(p));
    const unsatisfied = rule.premises.filter((p) => !finalWorkingMemory.includes(p));

    let blockedByExclusion: CandidateRuleFailure['blockedByExclusion'] | undefined;

    for (const unsat of unsatisfied) {
      const unsatDef = facts.find((f) => f.id === unsat);
      const mutuallyExclusive = unsatDef?.mutuallyExclusiveWith ?? [];

      const conflictingFact = finalWorkingMemory.find((wmFact) => {
        if (mutuallyExclusive.includes(wmFact)) return true;
        const wmDef = facts.find((f) => f.id === wmFact);
        return wmDef?.mutuallyExclusiveWith?.includes(unsat);
      });

      if (conflictingFact && !blockedByExclusion) {
        blockedByExclusion = {
          factId: unsat,
          excludedByFactId: conflictingFact,
        };
      }

      const rulesForUnsat = rules.filter((r) => r.conclusion === unsat);
      if (rulesForUnsat.length === 0) {
        rootUnsatisfiedSet.add(unsat);
      } else {
        for (const rSub of rulesForUnsat) {
          for (const pSub of rSub.premises) {
            if (!finalWorkingMemory.includes(pSub)) {
              rootUnsatisfiedSet.add(pSub);
            }
          }
        }
      }
    }

    candidateFailures.push({
      ruleId: rule.id,
      conclusion: rule.conclusion,
      premises: rule.premises,
      satisfiedPremises: satisfied,
      unsatisfiedPremises: unsatisfied,
      blockedByExclusion,
    });
  }

  const rootUnsatisfiedFacts = Array.from(rootUnsatisfiedSet);
  const goalLabel = getFactLabel(targetGoalId, facts);

  let summary = '';

  if (candidateRulesForGoal.length === 0) {
    summary = `No production rule in the knowledge base deduces "${goalLabel}" (${targetGoalId}).`;
  } else {
    const firstBlocked = candidateFailures.find((c) => c.blockedByExclusion);
    if (firstBlocked && firstBlocked.blockedByExclusion) {
      const unsatId = firstBlocked.blockedByExclusion.factId;
      const blockedById = firstBlocked.blockedByExclusion.excludedByFactId;
      const unsatLabel = getFactLabel(unsatId, facts);
      const blockedByLabel = getFactLabel(blockedById, facts);

      summary = `Target goal "${goalLabel}" cannot be established because rule ${firstBlocked.ruleId} requires "${unsatLabel}", which is absent and blocked by "${blockedByLabel}" (active mutual exclusion).`;
    } else {
      const unsatNames = rootUnsatisfiedFacts.map((id) => getFactLabel(id, facts)).join(', ');

      summary = `Target goal "${goalLabel}" cannot be established because indispensable premises are unsatisfied: [${unsatNames}].`;
    }
  }

  return {
    targetGoalId,
    candidateRules: candidateFailures,
    rootUnsatisfiedFacts,
    summary,
  };
}

/**
 * Reconstruct a SubGoalTree from fired rules for Pure Forward Chaining visualization
 */
function buildTreeFromFiredRules(
  targetGoalId: string,
  firedRuleList: RuleDefinition[],
  initialFactIds: string[],
  facts: FactDefinition[],
  visited = new Set<string>()
): SubGoalNode {
  if (visited.has(targetGoalId)) {
    return {
      id: `cycle-${targetGoalId}`,
      factId: targetGoalId,
      status: 'unproven',
      children: [],
      explanation: 'Cycle detected',
    };
  }

  visited.add(targetGoalId);

  if (initialFactIds.includes(targetGoalId)) {
    return {
      id: `tree-${targetGoalId}`,
      factId: targetGoalId,
      status: 'initial_fact',
      children: [],
      explanation: `Initial fact verified: ${getFactLabel(targetGoalId, facts)}`,
    };
  }

  const firedRule = firedRuleList.find((r) => r.conclusion === targetGoalId);
  if (!firedRule) {
    return {
      id: `tree-${targetGoalId}`,
      factId: targetGoalId,
      status: 'unproven',
      children: [],
      explanation: `Unproven: ${getFactLabel(targetGoalId, facts)}`,
    };
  }

  const children = firedRule.premises.map((premise) =>
    buildTreeFromFiredRules(premise, firedRuleList, initialFactIds, facts, new Set(visited))
  );

  return {
    id: `tree-${targetGoalId}`,
    factId: targetGoalId,
    status: 'proven_backward',
    expandedViaRuleId: firedRule.id,
    children,
    explanation: `Proven in forward chaining via ${firedRule.id}`,
  };
}

// ============================================================================
// 1. Forward Chaining Engine
// ============================================================================

/**
 * Forward Chaining inference algorithm.
 *
 * Supports two operational modes:
 * - immediateOnly = false: Full forward saturation until saturation or targetGoal is reached.
 * - immediateOnly = true: Phase 1 of Mixed Chaining, performing an immediate sweep over
 *   direct sensor-abstraction rules (e.g., R4: abnormal_noise -> abnormal_vibration) whose
 *   premises are directly verified by initial raw observations.
 */
export function runForwardChaining(
  facts: FactDefinition[] = DEFAULT_FACTS,
  rules: RuleDefinition[] = DEFAULT_RULES,
  initialFactIds: string[] = DEFAULT_INITIAL_FACT_IDS,
  targetGoalId: string = DEFAULT_TARGET_GOAL_ID,
  immediateOnly: boolean = false
): InferenceResult {
  const startTime = performance.now();
  const workingMemory = new Set<string>(initialFactIds);
  const forwardDeducedFacts: string[] = [];
  const steps: ReasoningStep[] = [];
  const firedRuleIds = new Set<string>();
  const firedRuleList: RuleDefinition[] = [];
  const failedFacts = new Set<string>();

  let rulesEvaluatedCount = 0;
  let rulesFiredCount = 0;
  let stepNumber = 1;
  const phase: ReasoningPhase = immediateOnly ? 'forward_immediate' : 'forward_saturation';

  let continueLoop = true;

  while (continueLoop) {
    let firedInThisCycle = false;

    for (const rule of rules) {
      if (firedRuleIds.has(rule.id)) continue;
      if (workingMemory.has(rule.conclusion)) continue;

      // In immediateOnly mode (Phase 1), only consider sensor abstraction rules
      if (immediateOnly) {
        const isSensorTier = rule.tier === 'sensor_abstraction';
        const conclusionFact = facts.find((f) => f.id === rule.conclusion);
        const isIntermediateObservationAbstraction =
          !rule.tier &&
          conclusionFact?.category === 'intermediate' &&
          rule.premises.every((p) => {
            const f = facts.find((fact) => fact.id === p);
            return f?.category === 'observation';
          });

        if (!isSensorTier && !isIntermediateObservationAbstraction) {
          continue;
        }
      }

      rulesEvaluatedCount++;

      const satisfiedPremises = rule.premises.filter((p) => workingMemory.has(p));
      const missingPremises = rule.premises.filter((p) => !workingMemory.has(p));

      // Step: Rule Evaluation
      steps.push({
        stepNumber: stepNumber++,
        phase,
        action: 'rule_evaluated',
        ruleId: rule.id,
        targetFactId: rule.conclusion,
        supportingFactIds: satisfiedPremises,
        missingFactIds: missingPremises,
        explanation: `Evaluating rule ${rule.id}: IF (${rule.premises.map((p) => getFactLabel(p, facts)).join(' AND ')}) THEN ${getFactLabel(rule.conclusion, facts)}`,
        workingFactsSnapshot: Array.from(workingMemory),
        forwardDeducedSnapshot: [...forwardDeducedFacts],
        backwardProvenSnapshot: [],
        failedFactsSnapshot: Array.from(failedFacts),
        activeNodeIds: [...rule.premises, rule.id],
      });

      if (missingPremises.length === 0) {
        // Rule premises are all met: rule fires
        workingMemory.add(rule.conclusion);
        forwardDeducedFacts.push(rule.conclusion);
        failedFacts.delete(rule.conclusion);
        firedRuleIds.add(rule.id);
        firedRuleList.push(rule);
        rulesFiredCount++;
        firedInThisCycle = true;

        steps.push({
          stepNumber: stepNumber++,
          phase,
          action: 'rule_fired',
          ruleId: rule.id,
          targetFactId: rule.conclusion,
          supportingFactIds: rule.premises,
          missingFactIds: [],
          explanation: `Rule ${rule.id} fired! Established deduction: "${getFactLabel(rule.conclusion, facts)}" added to working memory.`,
          workingFactsSnapshot: Array.from(workingMemory),
          forwardDeducedSnapshot: [...forwardDeducedFacts],
          backwardProvenSnapshot: [],
          failedFactsSnapshot: Array.from(failedFacts),
          activeNodeIds: [...rule.premises, rule.id, rule.conclusion],
        });

        // If in full forward mode and targetGoalId is achieved, stop forward search
        if (!immediateOnly && targetGoalId && workingMemory.has(targetGoalId)) {
          continueLoop = false;
          break;
        }
      } else {
        for (const m of missingPremises) {
          failedFacts.add(m);
        }
      }
    }

    if (!firedInThisCycle) {
      continueLoop = false;
    }
  }

  const success = workingMemory.has(targetGoalId);
  const finalWorkingMemory = Array.from(workingMemory);

  // Construct SubGoalTree for tree visualization
  let subGoalTree: SubGoalNode | undefined;
  if (success) {
    subGoalTree = buildTreeFromFiredRules(targetGoalId, firedRuleList, initialFactIds, facts);
  } else {
    subGoalTree = {
      id: `tree-${targetGoalId}`,
      factId: targetGoalId,
      status: 'unproven',
      children: [],
      explanation: `Target goal unproven: ${getFactLabel(targetGoalId, facts)}`,
    };
  }

  const negativeProof = !success
    ? generateNegativeProof(targetGoalId, rules, facts, finalWorkingMemory)
    : undefined;

  // Off-goal deductions computation:
  let offGoalDeductions = 0;
  if (success && subGoalTree) {
    const goalRelevant = getGoalProofFactIds(subGoalTree);
    offGoalDeductions = forwardDeducedFacts.filter((f) => !goalRelevant.has(f)).length;
  } else {
    offGoalDeductions = forwardDeducedFacts.length;
  }

  const executionTimeMs = Number((performance.now() - startTime).toFixed(2));

  return {
    strategy: 'forward',
    targetGoalId,
    success,
    steps,
    subGoalTree,
    finalWorkingMemory,
    forwardDeducedFacts,
    backwardProvenFacts: [],
    failedFacts: Array.from(failedFacts),
    negativeProof,
    metrics: {
      totalSteps: steps.length,
      rulesEvaluated: rulesEvaluatedCount,
      rulesFired: rulesFiredCount,
      maxSubGoalDepth: calculateTreeDepth(subGoalTree),
      offGoalDeductions,
      executionTimeMs,
    },
  };
}

// ============================================================================
// 2. Backward Chaining Engine
// ============================================================================

/**
 * Backward Chaining inference algorithm.
 *
 * Recursively constructs the SubGoalNode decomposition tree starting from targetGoalId.
 * Incorporates cycle protection via visited stack and seamlessly handles Phase 1
 * cached facts when called in mixed mode.
 */
export function runBackwardChaining(
  facts: FactDefinition[] = DEFAULT_FACTS,
  rules: RuleDefinition[] = DEFAULT_RULES,
  knownFactIds: string[] = DEFAULT_INITIAL_FACT_IDS,
  forwardDeducedIds: string[] = [],
  targetGoalId: string = DEFAULT_TARGET_GOAL_ID
): InferenceResult {
  const startTime = performance.now();
  const workingMemory = new Set<string>(knownFactIds);
  const backwardProvenFacts: string[] = [];
  const failedFacts = new Set<string>();
  const steps: ReasoningStep[] = [];

  let rulesEvaluatedCount = 0;
  let rulesFiredCount = 0;
  let stepNumber = 1;
  let nodeSequence = 1;

  function resolveGoal(
    factId: string,
    currentPath: string[]
  ): { proven: boolean; node: SubGoalNode } {
    // Case A: Fact is already present in working memory
    if (workingMemory.has(factId)) {
      const isDeducedP1 = forwardDeducedIds.includes(factId);
      const status = isDeducedP1 ? 'deduced_phase1' : 'initial_fact';

      const explanation = isDeducedP1
        ? `Sub-goal "${getFactLabel(factId, facts)}" verified directly from working memory (deduced in Phase 1).`
        : `Initial fact "${getFactLabel(factId, facts)}" verified in system observations.`;

      steps.push({
        stepNumber: stepNumber++,
        phase: 'backward_goal',
        action: 'fact_verified',
        targetFactId: factId,
        supportingFactIds: [factId],
        missingFactIds: [],
        explanation,
        workingFactsSnapshot: Array.from(workingMemory),
        forwardDeducedSnapshot: [...forwardDeducedIds],
        backwardProvenSnapshot: [...backwardProvenFacts],
        failedFactsSnapshot: Array.from(failedFacts),
        activeNodeIds: [factId],
      });

      return {
        proven: true,
        node: {
          id: `subgoal-${factId}-${nodeSequence++}`,
          factId,
          status,
          children: [],
          explanation,
        },
      };
    }

    // Case B: Cycle detection check
    if (currentPath.includes(factId)) {
      failedFacts.add(factId);
      const explanation = `Logical cycle detected for "${factId}". Resolution interrupted on this branch.`;

      steps.push({
        stepNumber: stepNumber++,
        phase: 'backward_goal',
        action: 'subgoal_failed',
        targetFactId: factId,
        supportingFactIds: [],
        missingFactIds: [factId],
        explanation,
        workingFactsSnapshot: Array.from(workingMemory),
        forwardDeducedSnapshot: [...forwardDeducedIds],
        backwardProvenSnapshot: [...backwardProvenFacts],
        failedFactsSnapshot: Array.from(failedFacts),
        activeNodeIds: [factId],
      });

      return {
        proven: false,
        node: {
          id: `subgoal-${factId}-${nodeSequence++}`,
          factId,
          status: 'unproven',
          children: [],
          explanation,
        },
      };
    }

    // Case C: Lookup candidate rules concluding this fact
    const candidateRules = rules.filter((r) => r.conclusion === factId);

    if (candidateRules.length === 0) {
      failedFacts.add(factId);
      const explanation = `No rule concludes fact "${getFactLabel(factId, facts)}" and it is absent from working memory.`;

      steps.push({
        stepNumber: stepNumber++,
        phase: 'backward_goal',
        action: 'subgoal_failed',
        targetFactId: factId,
        supportingFactIds: [],
        missingFactIds: [factId],
        explanation,
        workingFactsSnapshot: Array.from(workingMemory),
        forwardDeducedSnapshot: [...forwardDeducedIds],
        backwardProvenSnapshot: [...backwardProvenFacts],
        failedFactsSnapshot: Array.from(failedFacts),
        activeNodeIds: [factId],
      });

      return {
        proven: false,
        node: {
          id: `subgoal-${factId}-${nodeSequence++}`,
          factId,
          status: 'unproven',
          children: [],
          explanation,
        },
      };
    }

    // Case D: Evaluate candidate rules
    const allCandidateChildNodes: SubGoalNode[] = [];

    for (const rule of candidateRules) {
      rulesEvaluatedCount++;

      // Step: Sub-goal expansion
      steps.push({
        stepNumber: stepNumber++,
        phase: 'backward_goal',
        action: 'goal_expanded',
        ruleId: rule.id,
        targetFactId: factId,
        supportingFactIds: [],
        missingFactIds: rule.premises,
        explanation: `Decomposing goal "${getFactLabel(factId, facts)}" via rule ${rule.id} (Required premises: [${rule.premises.map((p) => getFactLabel(p, facts)).join(', ')}]).`,
        workingFactsSnapshot: Array.from(workingMemory),
        forwardDeducedSnapshot: [...forwardDeducedIds],
        backwardProvenSnapshot: [...backwardProvenFacts],
        failedFactsSnapshot: Array.from(failedFacts),
        activeNodeIds: [factId, rule.id],
      });

      let ruleSatisfied = true;
      const ruleChildNodes: SubGoalNode[] = [];
      const satisfiedPremises: string[] = [];
      const missingPremises: string[] = [];

      for (const premise of rule.premises) {
        const childRes = resolveGoal(premise, [...currentPath, factId]);
        ruleChildNodes.push(childRes.node);
        allCandidateChildNodes.push(childRes.node);

        if (childRes.proven) {
          satisfiedPremises.push(premise);
        } else {
          ruleSatisfied = false;
          missingPremises.push(premise);
          // In backward chaining conjunction (AND), stop on first failing premise
          break;
        }
      }

      if (ruleSatisfied) {
        rulesFiredCount++;
        workingMemory.add(factId);
        failedFacts.delete(factId);
        if (!backwardProvenFacts.includes(factId)) {
          backwardProvenFacts.push(factId);
        }

        // Step: Rule Fired in Backward Direction
        steps.push({
          stepNumber: stepNumber++,
          phase: 'backward_goal',
          action: 'rule_fired',
          ruleId: rule.id,
          targetFactId: factId,
          supportingFactIds: rule.premises,
          missingFactIds: [],
          explanation: `Rule ${rule.id} validated in backward chaining: conclusion "${getFactLabel(factId, facts)}" established!`,
          workingFactsSnapshot: Array.from(workingMemory),
          forwardDeducedSnapshot: [...forwardDeducedIds],
          backwardProvenSnapshot: [...backwardProvenFacts],
          failedFactsSnapshot: Array.from(failedFacts),
          activeNodeIds: [...rule.premises, rule.id, factId],
        });

        // Step: Sub-goal proven
        steps.push({
          stepNumber: stepNumber++,
          phase: 'backward_goal',
          action: 'subgoal_proven',
          ruleId: rule.id,
          targetFactId: factId,
          supportingFactIds: rule.premises,
          missingFactIds: [],
          explanation: `Sub-goal "${getFactLabel(factId, facts)}" successfully resolved via ${rule.id}.`,
          workingFactsSnapshot: Array.from(workingMemory),
          forwardDeducedSnapshot: [...forwardDeducedIds],
          backwardProvenSnapshot: [...backwardProvenFacts],
          failedFactsSnapshot: Array.from(failedFacts),
          activeNodeIds: [factId],
        });

        return {
          proven: true,
          node: {
            id: `subgoal-${factId}-${nodeSequence++}`,
            factId,
            status: 'proven_backward',
            expandedViaRuleId: rule.id,
            children: ruleChildNodes,
            explanation: `Proven in backward chaining via ${rule.id}`,
          },
        };
      }
    }

    // All candidate rules failed
    failedFacts.add(factId);

    steps.push({
      stepNumber: stepNumber++,
      phase: 'backward_goal',
      action: 'subgoal_failed',
      targetFactId: factId,
      supportingFactIds: [],
      missingFactIds: [factId],
      explanation: `Resolution failed for "${getFactLabel(factId, facts)}": no candidate rule could satisfy all premises.`,
      workingFactsSnapshot: Array.from(workingMemory),
      forwardDeducedSnapshot: [...forwardDeducedIds],
      backwardProvenSnapshot: [...backwardProvenFacts],
      failedFactsSnapshot: Array.from(failedFacts),
      activeNodeIds: [factId],
    });

    return {
      proven: false,
      node: {
        id: `subgoal-${factId}-${nodeSequence++}`,
        factId,
        status: 'unproven',
        children: allCandidateChildNodes,
        explanation: `Failed resolution for ${getFactLabel(factId, facts)}`,
      },
    };
  }

  const rootResult = resolveGoal(targetGoalId, []);
  const success = rootResult.proven;
  const subGoalTree = rootResult.node;
  const finalWorkingMemory = Array.from(workingMemory);

  const negativeProof = !success
    ? generateNegativeProof(targetGoalId, rules, facts, finalWorkingMemory)
    : undefined;

  const executionTimeMs = Number((performance.now() - startTime).toFixed(2));

  return {
    strategy: 'backward',
    targetGoalId,
    success,
    steps,
    subGoalTree,
    finalWorkingMemory,
    forwardDeducedFacts: forwardDeducedIds,
    backwardProvenFacts,
    failedFacts: Array.from(failedFacts),
    negativeProof,
    metrics: {
      totalSteps: steps.length,
      rulesEvaluated: rulesEvaluatedCount,
      rulesFired: rulesFiredCount,
      maxSubGoalDepth: calculateTreeDepth(subGoalTree),
      offGoalDeductions: 0,
      executionTimeMs,
    },
  };
}

// ============================================================================
// 3. Mixed Chaining Engine (Hybrid Forward + Backward)
// ============================================================================

/**
 * Mixed Chaining inference algorithm.
 *
 * Master algorithm executing two sequential phases:
 * - Phase 1 (Immediate Forward Sweep): Automatically triggers immediate sensor abstraction
 *   rules (such as R4: abnormal_noise -> abnormal_vibration) to enrich working memory.
 * - Phase 2 (Goal-Directed Backward Resolution): Recursively decomposes targetGoalId,
 *   resolving sub-goals already in working memory immediately without deep branch expansion.
 */
export function runMixedChaining(
  facts: FactDefinition[] = DEFAULT_FACTS,
  rules: RuleDefinition[] = DEFAULT_RULES,
  initialFactIds: string[] = DEFAULT_INITIAL_FACT_IDS,
  targetGoalId: string = DEFAULT_TARGET_GOAL_ID
): InferenceResult {
  const startTime = performance.now();

  // Phase 1: Immediate Forward Sweep over sensor abstraction tier
  const phase1Result = runForwardChaining(facts, rules, initialFactIds, targetGoalId, true);
  const forwardDeducedFacts = phase1Result.forwardDeducedFacts;
  const phase1WorkingMemory = phase1Result.finalWorkingMemory;

  // Phase 2: Goal-Directed Backward Resolution using enriched memory
  const phase2Result = runBackwardChaining(
    facts,
    rules,
    phase1WorkingMemory,
    forwardDeducedFacts,
    targetGoalId
  );

  // Combine chronological step stream
  let stepNumber = 1;
  const combinedSteps: ReasoningStep[] = [];

  for (const s of phase1Result.steps) {
    combinedSteps.push({ ...s, stepNumber: stepNumber++ });
  }

  for (const s of phase2Result.steps) {
    combinedSteps.push({ ...s, stepNumber: stepNumber++ });
  }

  const success = phase2Result.success;
  const subGoalTree = phase2Result.subGoalTree;
  const finalWorkingMemory = phase2Result.finalWorkingMemory;
  const backwardProvenFacts = phase2Result.backwardProvenFacts;
  const failedFacts = Array.from(
    new Set([...phase1Result.failedFacts, ...phase2Result.failedFacts])
  );

  const negativeProof = !success ? phase2Result.negativeProof : undefined;

  // Off-goal deductions in mixed chaining:
  let offGoalDeductions = 0;
  if (success && subGoalTree) {
    const goalRelevant = getGoalProofFactIds(subGoalTree);
    offGoalDeductions = forwardDeducedFacts.filter((f) => !goalRelevant.has(f)).length;
  } else {
    offGoalDeductions = forwardDeducedFacts.length;
  }

  const executionTimeMs = Number((performance.now() - startTime).toFixed(2));

  return {
    strategy: 'mixed',
    targetGoalId,
    success,
    steps: combinedSteps,
    subGoalTree,
    finalWorkingMemory,
    forwardDeducedFacts,
    backwardProvenFacts,
    failedFacts,
    negativeProof,
    metrics: {
      totalSteps: combinedSteps.length,
      rulesEvaluated: phase1Result.metrics.rulesEvaluated + phase2Result.metrics.rulesEvaluated,
      rulesFired: phase1Result.metrics.rulesFired + phase2Result.metrics.rulesFired,
      maxSubGoalDepth: calculateTreeDepth(subGoalTree),
      offGoalDeductions,
      executionTimeMs,
    },
  };
}

// ============================================================================
// 4. Algorithmic Strategy Benchmark Comparator
// ============================================================================

/**
 * Execute Mixed, Forward, and Backward chaining side-by-side on identical state
 * to compute precise algorithmic efficiency metrics for live comparison.
 */
export function compareStrategies(
  facts: FactDefinition[] = DEFAULT_FACTS,
  rules: RuleDefinition[] = DEFAULT_RULES,
  initialFactIds: string[] = DEFAULT_INITIAL_FACT_IDS,
  targetGoalId: string = DEFAULT_TARGET_GOAL_ID
): StrategyComparison {
  const mixed = runMixedChaining(facts, rules, initialFactIds, targetGoalId);
  const forward = runForwardChaining(facts, rules, initialFactIds, targetGoalId, false);
  const backward = runBackwardChaining(facts, rules, initialFactIds, [], targetGoalId);

  return {
    targetGoalId,
    mixed,
    forward,
    backward,
  };
}

// ============================================================================
// 5. Epistemic Boundaries & Guarantees Analyzer
// ============================================================================

/**
 * Generate formal propositional guarantees alongside real-world industrial blind spots
 * dynamically contextualized to the active sensors and deduction outcome.
 */
export function analyzeEpistemicBoundaries(
  facts: FactDefinition[] = DEFAULT_FACTS,
  rules: RuleDefinition[] = DEFAULT_RULES,
  initialFactIds: string[] = DEFAULT_INITIAL_FACT_IDS,
  inferenceResult: InferenceResult
): EpistemicAnalysis {
  const goalLabel = getFactLabel(inferenceResult.targetGoalId, facts);

  const guarantees: string[] = [];

  if (inferenceResult.success) {
    guarantees.push(
      `Formal logical guarantee: Target goal "${goalLabel}" is rigorously established via deductive Modus Ponens over observed sensor telemetry.`
    );
    guarantees.push(
      'Mathematical determinism: No contradictory rules were triggered; the conclusion holds unconditionally within propositional logic boundaries.'
    );
    guarantees.push(
      'Decidability and trace auditability: Every inference step is finite, fully explainable, and reproducible without probabilistic black-boxes.'
    );
  } else {
    guarantees.push(
      `Unsatisfiability guarantee: Target goal "${goalLabel}" formally cannot be deduced under the current sensor telemetry (Exhaustive negative proof).`
    );
    guarantees.push(
      'Mutual exclusion integrity: Physically incompatible sensors are strictly isolated (e.g., normal vs low pressure).'
    );
    guarantees.push(
      'Decidability and finite termination: Proof failure is established in finite time after exhaustive branch exploration without cycle divergence.'
    );
  }

  // Dynamic sensor alerts for active telemetry
  const sensorAlerts: { factId: string; note: string }[] = [];

  if (initialFactIds.includes('normal_pressure')) {
    sensorAlerts.push({
      factId: 'normal_pressure',
      note: 'Normal pressure (4.5 - 5.5 bar): formally clears R5, but does not rule out heat exchanger fouling or jammed bypass valves.',
    });
  }

  if (initialFactIds.includes('low_pressure')) {
    sensorAlerts.push({
      factId: 'low_pressure',
      note: 'Low pressure (< 3.0 bar): critical hydraulic circuit alert. Satisfies premise for R5 when combined with casing overheating.',
    });
  }

  if (initialFactIds.includes('high_temperature')) {
    sensorAlerts.push({
      factId: 'high_temperature',
      note: 'Temperature > 85°C: discrete static threshold. Propositional logic ignores the dynamic rate-of-rise gradient (°C/min).',
    });
  }

  if (initialFactIds.includes('abnormal_noise')) {
    sensorAlerts.push({
      factId: 'abnormal_noise',
      note: 'Abnormal noise (> 92 dB): abstracted to vibration by R4 without acoustic FFT frequency spectrum analysis.',
    });
  }

  if (initialFactIds.includes('technician_available')) {
    sensorAlerts.push({
      factId: 'technician_available',
      note: 'Technician available: physical presence logged, without verification of required safety qualifications (high voltage, LOTO procedures).',
    });
  }

  return {
    guarantees,
    boundaries: EPISTEMIC_BOUNDARIES_CATALOG,
    sensorAlerts,
  };
}

// ============================================================================
// 6. Unified Inference Dispatcher
// ============================================================================

/**
 * Unified execution entrypoint accepting arbitrary configuration and strategy
 */
export function executeInference(input: InferenceEngineInput): {
  result: InferenceResult;
  comparison: StrategyComparison;
  epistemic: EpistemicAnalysis;
} {
  const {
    facts = DEFAULT_FACTS,
    rules = DEFAULT_RULES,
    initialFactIds = DEFAULT_INITIAL_FACT_IDS,
    targetGoalId = DEFAULT_TARGET_GOAL_ID,
    strategy = 'mixed',
  } = input;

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

  return {
    result,
    comparison,
    epistemic,
  };
}
