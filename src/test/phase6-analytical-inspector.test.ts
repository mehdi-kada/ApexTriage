import { describe, it, expect } from 'vitest';
import {
  DEFAULT_FACTS,
  DEFAULT_RULES,
  DEFAULT_INITIAL_FACT_IDS,
  DEFAULT_TARGET_GOAL_ID,
  SCENARIO_PRESETS,
} from '@/lib/engine/knowledge-base';
import {
  executeInference,
  runMixedChaining,
  runForwardChaining,
  runBackwardChaining,
  compareStrategies,
  analyzeEpistemicBoundaries,
} from '@/lib/engine/inference-engine';
import { DICTIONARY } from '@/lib/i18n';

describe('Phase 6: Analytical Inspector Ledger & Strategy Benchmark Logic', () => {
  describe('1. Tab 1: Execution Trace & Proof Audit', () => {
    it('verifies trace steps are correctly categorized into Phase 1 and Phase 2 in Mixed Chaining', () => {
      const output = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        strategy: 'mixed',
      });

      const steps = output.result.steps;
      expect(steps.length).toBeGreaterThan(0);

      const phase1Steps = steps.filter((s) => s.phase === 'forward_immediate');
      const phase2Steps = steps.filter((s) => s.phase === 'backward_goal');

      expect(phase1Steps.length).toBeGreaterThan(0);
      expect(phase2Steps.length).toBeGreaterThan(0);

      // Phase 1 must contain R4 evaluation and firing
      const r4Fired = phase1Steps.find((s) => s.action === 'rule_fired' && s.ruleId === 'R4');
      expect(r4Fired).toBeDefined();
      expect(r4Fired?.targetFactId).toBe('abnormal_vibration');

      // Phase 2 must culminate in priority_intervention
      const finalStep = phase2Steps[phase2Steps.length - 1];
      expect(output.result.success).toBe(true);
      expect(finalStep.targetFactId).toBe('priority_intervention');
    });

    it('verifies Negative Proof diagnosis correctly identifies unsatisfied premises and mutual exclusion', () => {
      const coolingAuditPreset = SCENARIO_PRESETS.find((p) => p.id === 'cooling_audit')!;
      const output = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: coolingAuditPreset.initialFactIds,
        targetGoalId: coolingAuditPreset.targetGoalId,
        strategy: 'mixed',
      });

      expect(output.result.success).toBe(false);
      expect(output.result.negativeProof).toBeDefined();

      const diag = output.result.negativeProof!;
      expect(diag.targetGoalId).toBe('cooling_failure');
      expect(diag.rootUnsatisfiedFacts).toContain('low_pressure');

      const r5Failure = diag.candidateRules.find((r) => r.ruleId === 'R5');
      expect(r5Failure).toBeDefined();
      expect(r5Failure?.satisfiedPremises).toContain('high_temperature');
      expect(r5Failure?.unsatisfiedPremises).toContain('low_pressure');
      expect(r5Failure?.blockedByExclusion?.excludedByFactId).toBe('normal_pressure');
    });

    it('verifies snapshot integrity along the step scrubber', () => {
      const output = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        strategy: 'mixed',
      });

      const steps = output.result.steps;

      // In early steps before R4 fires, abnormal_vibration is not yet in working memory
      const step1 = steps[0];
      expect(step1.workingFactsSnapshot).not.toContain('abnormal_vibration');

      // Once R4 fires, abnormal_vibration is recorded in forwardDeducedSnapshot
      const r4FiredStep = steps.find((s) => s.action === 'rule_fired' && s.ruleId === 'R4')!;
      expect(r4FiredStep.forwardDeducedSnapshot).toContain('abnormal_vibration');
      expect(r4FiredStep.workingFactsSnapshot).toContain('abnormal_vibration');
    });
  });

  describe('2. Tab 2: Strategy Benchmark Multi-Paradigm Comparison', () => {
    it('compares Mixed, Forward, and Backward on the nominal baseline scenario', () => {
      const comparison = compareStrategies(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        DEFAULT_TARGET_GOAL_ID
      );

      expect(comparison.targetGoalId).toBe('priority_intervention');

      const { mixed, forward, backward } = comparison;

      // All 3 succeed in nominal conditions
      expect(mixed.success).toBe(true);
      expect(forward.success).toBe(true);
      expect(backward.success).toBe(true);

      // Mixed chaining prunes depth compared to pure backward (3 vs 4)
      expect(mixed.metrics.maxSubGoalDepth).toBe(3);
      expect(backward.metrics.maxSubGoalDepth).toBe(4);

      // Forward chaining incurs off-goal deductions (e.g., intermediate/other rule firings)
      // While Mixed chaining has 0 off-goal deductions for priority_intervention
      expect(mixed.metrics.offGoalDeductions).toBe(0);
      expect(backward.metrics.offGoalDeductions).toBe(0);

      // Execution times are numeric and non-negative
      expect(mixed.metrics.executionTimeMs).toBeGreaterThanOrEqual(0);
      expect(forward.metrics.executionTimeMs).toBeGreaterThanOrEqual(0);
      expect(backward.metrics.executionTimeMs).toBeGreaterThanOrEqual(0);
    });

    it('verifies benchmark metrics on cooling failure negative proof scenario', () => {
      const coolingAuditPreset = SCENARIO_PRESETS.find((p) => p.id === 'cooling_audit')!;
      const comparison = compareStrategies(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        coolingAuditPreset.initialFactIds,
        coolingAuditPreset.targetGoalId
      );

      // All 3 fail because low_pressure is false
      expect(comparison.mixed.success).toBe(false);
      expect(comparison.forward.success).toBe(false);
      expect(comparison.backward.success).toBe(false);

      expect(comparison.mixed.negativeProof).toBeDefined();
      expect(comparison.backward.negativeProof).toBeDefined();
    });
  });

  describe('3. Tab 3: Epistemic & Operational Boundaries Analysis', () => {
    it('generates formal propositional guarantees and 4 canonical epistemic boundaries', () => {
      const output = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        strategy: 'mixed',
      });

      const { epistemic } = output;

      // Guarantees list
      expect(epistemic.guarantees.length).toBeGreaterThanOrEqual(3);
      expect(epistemic.guarantees[0].en).toContain('Modus Ponens');

      // Canonical 4 boundaries
      expect(epistemic.boundaries).toHaveLength(4);

      const boundaryIds = epistemic.boundaries.map((b) => b.id);
      expect(boundaryIds).toContain('physical_cause');
      expect(boundaryIds).toContain('technician_competence');
      expect(boundaryIds).toContain('latent_cooling');
      expect(boundaryIds).toContain('binary_thresholds');

      // Severity levels
      const physicalCause = epistemic.boundaries.find((b) => b.id === 'physical_cause')!;
      expect(physicalCause.severity).toBe('warning');

      const techCompetence = epistemic.boundaries.find((b) => b.id === 'technician_competence')!;
      expect(techCompetence.severity).toBe('critical');
    });

    it('generates dynamic sensor alerts responding to active telemetry', () => {
      const nominalOutput = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: ['high_temperature', 'abnormal_noise', 'technician_available', 'normal_pressure'],
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        strategy: 'mixed',
      });

      const alertFactIds = nominalOutput.epistemic.sensorAlerts.map((a) => a.factId);
      expect(alertFactIds).toContain('high_temperature');
      expect(alertFactIds).toContain('abnormal_noise');
      expect(alertFactIds).toContain('technician_available');
      expect(alertFactIds).toContain('normal_pressure');
      expect(alertFactIds).not.toContain('low_pressure');

      // When activating low_pressure instead of normal_pressure
      const emergencyOutput = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: ['high_temperature', 'low_pressure'],
        targetGoalId: 'cooling_failure',
        strategy: 'mixed',
      });

      const emergencyAlertFactIds = emergencyOutput.epistemic.sensorAlerts.map((a) => a.factId);
      expect(emergencyAlertFactIds).toContain('low_pressure');
      expect(emergencyAlertFactIds).not.toContain('normal_pressure');
    });
  });

  describe('4. Inspector Dictionary Completeness in English', () => {
    it('confirms all Inspector dictionary keys exist in English', () => {
      const en = DICTIONARY.en.inspector;

      const keys = Object.keys(en) as (keyof typeof en)[];
      expect(keys.length).toBeGreaterThan(15);

      keys.forEach((k) => {
        expect(en[k]).toBeDefined();
        expect(typeof en[k]).toBe('string');
        expect(en[k].length).toBeGreaterThan(0);
      });
    });
  });
});
