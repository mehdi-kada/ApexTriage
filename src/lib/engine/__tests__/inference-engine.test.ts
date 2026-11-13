import { describe, it, expect } from 'vitest';
import {
  runForwardChaining,
  runBackwardChaining,
  runMixedChaining,
  compareStrategies,
  analyzeEpistemicBoundaries,
  calculateTreeDepth,
  getGoalProofFactIds,
  executeInference,
} from '../inference-engine';
import {
  DEFAULT_FACTS,
  DEFAULT_RULES,
  DEFAULT_INITIAL_FACT_IDS,
  DEFAULT_TARGET_GOAL_ID,
  SCENARIO_PRESETS,
} from '../knowledge-base';
import { FactDefinition, RuleDefinition } from '../types';

describe('Phase 3: Core Declarative Inference Engine', () => {
  // ==========================================================================
  // 1. Phase 1 Immediate Forward Deduction Verification
  // ==========================================================================
  describe('1. Phase 1: Immediate Forward Deduction (Sensor Abstraction Sweep)', () => {
    it('fires R4 immediately from abnormal_noise to produce abnormal_vibration in nominal scenario', () => {
      const result = runForwardChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        DEFAULT_TARGET_GOAL_ID,
        true // immediateOnly = true (Phase 1)
      );

      expect(result.forwardDeducedFacts).toContain('abnormal_vibration');
      expect(result.forwardDeducedFacts).toHaveLength(1);
      expect(result.finalWorkingMemory).toContain('abnormal_vibration');

      // Verifies that R1, R2, R3, R5 did not fire during Phase 1
      expect(result.finalWorkingMemory).not.toContain('probable_failure');
      expect(result.finalWorkingMemory).not.toContain('high_priority');
      expect(result.finalWorkingMemory).not.toContain('priority_intervention');

      // Verifies all steps are tagged as 'forward_immediate'
      expect(result.steps.length).toBeGreaterThan(0);
      for (const step of result.steps) {
        expect(step.phase).toBe('forward_immediate');
      }

      // Verifies rule firing step specifically for R4
      const firedStep = result.steps.find((s) => s.action === 'rule_fired');
      expect(firedStep).toBeDefined();
      expect(firedStep?.ruleId).toBe('R4');
      expect(firedStep?.targetFactId).toBe('abnormal_vibration');
      expect(firedStep?.supportingFactIds).toContain('abnormal_noise');
      expect(firedStep?.activeNodeIds).toContain('R4');
    });

    it('does not fire R4 if abnormal_noise is not present in initial facts', () => {
      const factsWithoutNoise = DEFAULT_INITIAL_FACT_IDS.filter((id) => id !== 'abnormal_noise');
      const result = runForwardChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        factsWithoutNoise,
        DEFAULT_TARGET_GOAL_ID,
        true
      );

      expect(result.forwardDeducedFacts).not.toContain('abnormal_vibration');
      expect(result.forwardDeducedFacts).toHaveLength(0);
      expect(result.metrics.rulesFired).toBe(0);
    });
  });

  // ==========================================================================
  // 2. Phase 2 Backward Goal Resolution & Tree Construction
  // ==========================================================================
  describe('2. Phase 2: Backward Goal Resolution & Sub-Goal Tree Construction', () => {
    it('decomposes priority_intervention through R3 -> R2 -> R1 and resolves abnormal_vibration from Phase 1 working memory', () => {
      const mixedResult = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        'priority_intervention'
      );

      expect(mixedResult.success).toBe(true);
      expect(mixedResult.strategy).toBe('mixed');
      expect(mixedResult.targetGoalId).toBe('priority_intervention');

      // Working memory must contain all initial facts + Phase 1 derived + Phase 2 proven
      expect(mixedResult.finalWorkingMemory).toContain('abnormal_vibration');
      expect(mixedResult.finalWorkingMemory).toContain('probable_failure');
      expect(mixedResult.finalWorkingMemory).toContain('high_priority');
      expect(mixedResult.finalWorkingMemory).toContain('priority_intervention');

      expect(mixedResult.forwardDeducedFacts).toEqual(['abnormal_vibration']);
      expect(mixedResult.backwardProvenFacts).toContain('probable_failure');
      expect(mixedResult.backwardProvenFacts).toContain('high_priority');
      expect(mixedResult.backwardProvenFacts).toContain('priority_intervention');

      // Tree structure verification
      const tree = mixedResult.subGoalTree;
      expect(tree).toBeDefined();
      expect(tree?.factId).toBe('priority_intervention');
      expect(tree?.status).toBe('proven_backward');
      expect(tree?.expandedViaRuleId).toBe('R3');

      // R3 children: high_priority and technician_available
      expect(tree?.children).toHaveLength(2);
      const highPriorityNode = tree?.children.find((c) => c.factId === 'high_priority');
      const techNode = tree?.children.find((c) => c.factId === 'technician_available');

      expect(techNode?.status).toBe('initial_fact');
      expect(highPriorityNode?.status).toBe('proven_backward');
      expect(highPriorityNode?.expandedViaRuleId).toBe('R2');

      // R2 children: probable_failure and critical_equipment
      expect(highPriorityNode?.children).toHaveLength(2);
      const probFailNode = highPriorityNode?.children.find((c) => c.factId === 'probable_failure');
      const critNode = highPriorityNode?.children.find((c) => c.factId === 'critical_equipment');

      expect(critNode?.status).toBe('initial_fact');
      expect(probFailNode?.status).toBe('proven_backward');
      expect(probFailNode?.expandedViaRuleId).toBe('R1');

      // R1 children: high_temperature and abnormal_vibration
      expect(probFailNode?.children).toHaveLength(2);
      const highTempNode = probFailNode?.children.find((c) => c.factId === 'high_temperature');
      const vibrationNode = probFailNode?.children.find((c) => c.factId === 'abnormal_vibration');

      expect(highTempNode?.status).toBe('initial_fact');

      // CRITICAL ACADEMIC REQUIREMENT:
      // abnormal_vibration was already in working memory from Phase 1,
      // so it is tagged as 'deduced_phase1' and does NOT expand R4 further (children are empty)!
      expect(vibrationNode?.status).toBe('deduced_phase1');
      expect(vibrationNode?.children).toHaveLength(0);

      // Max tree depth in Mixed Chaining must be exactly 3
      const mixedDepth = calculateTreeDepth(tree);
      expect(mixedDepth).toBe(3);
    });

    it('verifies that Pure Backward Chaining expands R4 to reach abnormal_noise, resulting in depth 4', () => {
      // In pure backward chaining, forwardDeducedFacts is empty and abnormal_vibration is not in initial facts
      const pureBackward = runBackwardChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        [], // no Phase 1 deductions
        'priority_intervention'
      );

      expect(pureBackward.success).toBe(true);
      const tree = pureBackward.subGoalTree;
      expect(tree).toBeDefined();

      // Find abnormal_vibration node in the pure backward tree
      const highPriorityNode = tree?.children.find((c) => c.factId === 'high_priority');
      const probFailNode = highPriorityNode?.children.find((c) => c.factId === 'probable_failure');
      const vibrationNode = probFailNode?.children.find((c) => c.factId === 'abnormal_vibration');

      // In pure backward chaining, abnormal_vibration is proven via R4!
      expect(vibrationNode?.status).toBe('proven_backward');
      expect(vibrationNode?.expandedViaRuleId).toBe('R4');
      expect(vibrationNode?.children).toHaveLength(1);
      expect(vibrationNode?.children[0].factId).toBe('abnormal_noise');
      expect(vibrationNode?.children[0].status).toBe('initial_fact');

      // Max depth in Pure Backward Chaining is 4 (priority_intervention -> high_priority -> probable_failure -> abnormal_vibration -> abnormal_noise)
      const backwardDepth = calculateTreeDepth(tree);
      expect(backwardDepth).toBe(4);
    });
  });

  // ==========================================================================
  // 3. Negative Proof Verification (cooling_failure)
  // ==========================================================================
  describe('3. Negative Proof Verification (Scenario 2: cooling_audit)', () => {
    it('verifies cooling_failure cannot be deduced under nominal facts and pinpoints missing low_pressure', () => {
      const result = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        'cooling_failure'
      );

      expect(result.success).toBe(false);
      expect(result.targetGoalId).toBe('cooling_failure');
      expect(result.finalWorkingMemory).not.toContain('cooling_failure');

      // Negative proof diagnosis
      const negativeProof = result.negativeProof;
      expect(negativeProof).toBeDefined();
      expect(negativeProof?.targetGoalId).toBe('cooling_failure');
      expect(negativeProof?.rootUnsatisfiedFacts).toContain('low_pressure');

      // Candidate rule failure for R5
      expect(negativeProof?.candidateRules).toHaveLength(1);
      const r5Failure = negativeProof?.candidateRules[0];
      expect(r5Failure?.ruleId).toBe('R5');
      expect(r5Failure?.satisfiedPremises).toContain('high_temperature');
      expect(r5Failure?.unsatisfiedPremises).toContain('low_pressure');

      // Mutual exclusion diagnosis: low_pressure is blocked by normal_pressure
      expect(r5Failure?.blockedByExclusion).toBeDefined();
      expect(r5Failure?.blockedByExclusion?.factId).toBe('low_pressure');
      expect(r5Failure?.blockedByExclusion?.excludedByFactId).toBe('normal_pressure');

      // English explanation
      expect(negativeProof?.summary.en).toContain('R5');
      expect(negativeProof?.summary.en).toContain('mutual exclusion');
    });

    it('verifies What-If Cooling Emergency (Scenario 3) successfully deduces cooling_failure when low_pressure is active', () => {
      const scenario = SCENARIO_PRESETS.find((s) => s.id === 'cooling_emergency')!;
      const result = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        scenario.initialFactIds,
        scenario.targetGoalId
      );

      expect(result.success).toBe(true);
      expect(result.finalWorkingMemory).toContain('cooling_failure');
      expect(result.backwardProvenFacts).toContain('cooling_failure');

      const r5Tree = result.subGoalTree;
      expect(r5Tree?.factId).toBe('cooling_failure');
      expect(r5Tree?.status).toBe('proven_backward');
      expect(r5Tree?.expandedViaRuleId).toBe('R5');
      expect(r5Tree?.children).toHaveLength(2);
      expect(r5Tree?.children.map((c) => c.status)).toEqual(['initial_fact', 'initial_fact']);
    });

    it('verifies What-If Resource Bottleneck (Scenario 4) proves high_priority but fails priority_intervention', () => {
      const scenario = SCENARIO_PRESETS.find((s) => s.id === 'resource_bottleneck')!;
      const result = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        scenario.initialFactIds,
        scenario.targetGoalId
      );

      expect(result.success).toBe(false);
      expect(result.finalWorkingMemory).toContain('high_priority');
      expect(result.finalWorkingMemory).not.toContain('priority_intervention');

      const negativeProof = result.negativeProof;
      expect(negativeProof?.rootUnsatisfiedFacts).toContain('technician_available');
      const r3Failure = negativeProof?.candidateRules.find((c) => c.ruleId === 'R3');
      expect(r3Failure?.satisfiedPremises).toContain('high_priority');
      expect(r3Failure?.unsatisfiedPremises).toContain('technician_available');
      expect(r3Failure?.blockedByExclusion).toBeUndefined(); // no mutual exclusion, simply unprovided
    });
  });

  // ==========================================================================
  // 4. Mutual Exclusion & Custom Rule Base Safety
  // ==========================================================================
  describe('4. Mutual Exclusion & Custom Rules Safety', () => {
    it('safely handles cyclic custom rules without infinite loop or stack overflow', () => {
      const customFacts: FactDefinition[] = [
        ...DEFAULT_FACTS,
        {
          id: 'fact_alpha',
          label: { en: 'Fact Alpha' },
          description: { en: 'Alpha' },
          category: 'intermediate',
          defaultInitial: false,
        },
        {
          id: 'fact_beta',
          label: { en: 'Fact Beta' },
          description: { en: 'Beta' },
          category: 'intermediate',
          defaultInitial: false,
        },
      ];

      // Cyclic rules: Alpha -> Beta and Beta -> Alpha
      const customRules: RuleDefinition[] = [
        ...DEFAULT_RULES,
        {
          id: 'R_CYCLE_1',
          premises: ['fact_alpha'],
          conclusion: 'fact_beta',
          tier: 'diagnostic',
          description: { en: 'Alpha -> Beta' },
        },
        {
          id: 'R_CYCLE_2',
          premises: ['fact_beta'],
          conclusion: 'fact_alpha',
          tier: 'diagnostic',
          description: { en: 'Beta -> Alpha' },
        },
      ];

      // Pure backward chaining on fact_alpha
      const backwardResult = runBackwardChaining(
        customFacts,
        customRules,
        DEFAULT_INITIAL_FACT_IDS,
        [],
        'fact_alpha'
      );

      expect(backwardResult.success).toBe(false);
      expect(backwardResult.failedFacts).toContain('fact_alpha');

      // Forward chaining with cyclic rules terminates cleanly
      const forwardResult = runForwardChaining(
        customFacts,
        customRules,
        DEFAULT_INITIAL_FACT_IDS,
        'fact_alpha',
        false
      );

      expect(forwardResult.success).toBe(false);

      // Mixed chaining terminates cleanly
      const mixedResult = runMixedChaining(
        customFacts,
        customRules,
        DEFAULT_INITIAL_FACT_IDS,
        'fact_alpha'
      );

      expect(mixedResult.success).toBe(false);
    });

    it('evaluates custom user-defined facts and rules across all 3 strategies', () => {
      const customFacts: FactDefinition[] = [
        ...DEFAULT_FACTS,
        {
          id: 'hydraulic_oil_low',
          label: { en: 'Low Hydraulic Oil Level' },
          description: { en: 'Tank below threshold' },
          category: 'observation',
          defaultInitial: true,
        },
        {
          id: 'pump_cavitation_risk',
          label: { en: 'Pump Cavitation Risk' },
          description: { en: 'Cavitation risk' },
          category: 'goal',
          defaultInitial: false,
        },
      ];

      const customRules: RuleDefinition[] = [
        ...DEFAULT_RULES,
        {
          id: 'R_CUSTOM_CAVITATION',
          premises: ['hydraulic_oil_low', 'abnormal_vibration'],
          conclusion: 'pump_cavitation_risk',
          tier: 'diagnostic',
          description: {
            en: 'IF low oil AND abnormal vibration THEN pump cavitation risk',
          },
        },
      ];

      const initialFacts = [...DEFAULT_INITIAL_FACT_IDS, 'hydraulic_oil_low'];

      const mixed = runMixedChaining(
        customFacts,
        customRules,
        initialFacts,
        'pump_cavitation_risk'
      );

      expect(mixed.success).toBe(true);
      expect(mixed.finalWorkingMemory).toContain('pump_cavitation_risk');
      expect(mixed.subGoalTree?.expandedViaRuleId).toBe('R_CUSTOM_CAVITATION');

      const forward = runForwardChaining(
        customFacts,
        customRules,
        initialFacts,
        'pump_cavitation_risk',
        false
      );
      expect(forward.success).toBe(true);

      const backward = runBackwardChaining(
        customFacts,
        customRules,
        initialFacts,
        [],
        'pump_cavitation_risk'
      );
      expect(backward.success).toBe(true);
    });
  });

  // ==========================================================================
  // 5. Strategy Comparator & Algorithmic Benchmark Metrics
  // ==========================================================================
  describe('5. Strategy Comparator & Algorithmic Benchmark Metrics', () => {
    it('computes live comparative metrics across mixed, forward, and backward', () => {
      const comparison = compareStrategies(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        'priority_intervention'
      );

      expect(comparison.targetGoalId).toBe('priority_intervention');
      expect(comparison.mixed.success).toBe(true);
      expect(comparison.forward.success).toBe(true);
      expect(comparison.backward.success).toBe(true);

      // Sub-goal depth: Mixed is 3, Pure Backward is 4
      expect(comparison.mixed.metrics.maxSubGoalDepth).toBe(3);
      expect(comparison.backward.metrics.maxSubGoalDepth).toBe(4);

      // Off-goal deductions for priority_intervention should be 0 because all deduced facts are on proof path
      expect(comparison.mixed.metrics.offGoalDeductions).toBe(0);
      expect(comparison.backward.metrics.offGoalDeductions).toBe(0);
      expect(comparison.forward.metrics.offGoalDeductions).toBe(0);

      // Rules fired
      expect(comparison.mixed.metrics.rulesFired).toBeGreaterThan(0);
      expect(comparison.forward.metrics.rulesFired).toBe(4); // R4, R1, R2, R3
      expect(comparison.backward.metrics.rulesFired).toBe(4);
    });

    it('demonstrates off-goal deductions when targetGoal is cooling_failure', () => {
      const comparison = compareStrategies(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        'cooling_failure'
      );

      // Pure Forward deduces R4, R1, R2, R3 (4 off-goal deductions)
      expect(comparison.forward.metrics.offGoalDeductions).toBe(4);

      // Mixed chaining only performs Phase 1 immediate sweep, deducing R4 (1 off-goal deduction)
      expect(comparison.mixed.metrics.offGoalDeductions).toBe(1);

      // Pure backward chaining performs 0 off-goal deductions
      expect(comparison.backward.metrics.offGoalDeductions).toBe(0);
    });
  });

  // ==========================================================================
  // 6. Epistemic Boundaries & Guarantees Analyzer
  // ==========================================================================
  describe('6. Epistemic Boundaries & Guarantees Analyzer', () => {
    it('generates formal guarantees and dynamic operational alerts', () => {
      const mixedResult = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        'priority_intervention'
      );

      const analysis = analyzeEpistemicBoundaries(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        mixedResult
      );

      expect(analysis.guarantees.length).toBeGreaterThanOrEqual(2);
      expect(analysis.boundaries).toHaveLength(4);

      // Dynamic alerts for active sensors
      const alertFactIds = analysis.sensorAlerts.map((a) => a.factId);
      expect(alertFactIds).toContain('normal_pressure');
      expect(alertFactIds).toContain('high_temperature');
      expect(alertFactIds).toContain('abnormal_noise');
      expect(alertFactIds).toContain('technician_available');
    });
  });

  // ==========================================================================
  // 7. Unified executeInference Dispatcher
  // ==========================================================================
  describe('7. Unified executeInference Dispatcher', () => {
    it('executes inference and bundles result, comparison, and epistemic analysis', () => {
      const output = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        strategy: 'mixed',
      });

      expect(output.result.success).toBe(true);
      expect(output.result.strategy).toBe('mixed');
      expect(output.comparison.targetGoalId).toBe(DEFAULT_TARGET_GOAL_ID);
      expect(output.epistemic.boundaries).toHaveLength(4);
    });
  });
});
