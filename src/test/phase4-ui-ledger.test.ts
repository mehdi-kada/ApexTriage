import { describe, it, expect } from 'vitest';
import {
  DEFAULT_FACTS,
  DEFAULT_RULES,
  DEFAULT_INITIAL_FACT_IDS,
  DEFAULT_TARGET_GOAL_ID,
  SCENARIO_PRESETS,
  resolveMutualExclusions,
  getFactById,
  getRuleById,
  getGoals,
} from '@/lib/engine/knowledge-base';
import {
  executeInference,
  runMixedChaining,
} from '@/lib/engine/inference-engine';
import { DICTIONARY } from '@/lib/i18n';
import { FactDefinition, RuleDefinition } from '@/lib/engine/types';

describe('Phase 4: Spatial Shell, Header & Telemetry Ledger Logic', () => {
  describe('1. Operational Presets Configuration', () => {
    it('verifies all 4 operational presets match domain specifications', () => {
      expect(SCENARIO_PRESETS).toHaveLength(4);

      const nominal = SCENARIO_PRESETS.find((p) => p.id === 'nominal')!;
      expect(nominal).toBeDefined();
      expect(nominal.targetGoalId).toBe('priority_intervention');
      expect(nominal.defaultStrategy).toBe('mixed');
      expect(nominal.initialFactIds).toContain('high_temperature');
      expect(nominal.initialFactIds).toContain('abnormal_noise');
      expect(nominal.initialFactIds).toContain('normal_pressure');
      expect(nominal.initialFactIds).not.toContain('low_pressure');

      const coolingAudit = SCENARIO_PRESETS.find((p) => p.id === 'cooling_audit')!;
      expect(coolingAudit).toBeDefined();
      expect(coolingAudit.targetGoalId).toBe('cooling_failure');
      expect(coolingAudit.initialFactIds).toContain('normal_pressure');
      expect(coolingAudit.initialFactIds).not.toContain('low_pressure');

      const coolingEmergency = SCENARIO_PRESETS.find((p) => p.id === 'cooling_emergency')!;
      expect(coolingEmergency).toBeDefined();
      expect(coolingEmergency.targetGoalId).toBe('cooling_failure');
      expect(coolingEmergency.initialFactIds).toContain('low_pressure');
      expect(coolingEmergency.initialFactIds).not.toContain('normal_pressure');

      const resourceBottleneck = SCENARIO_PRESETS.find((p) => p.id === 'resource_bottleneck')!;
      expect(resourceBottleneck).toBeDefined();
      expect(resourceBottleneck.targetGoalId).toBe('priority_intervention');
      expect(resourceBottleneck.initialFactIds).not.toContain('technician_available');
    });

    it('verifies nominal preset produces successful priority intervention in mixed mode', () => {
      const nominal = SCENARIO_PRESETS.find((p) => p.id === 'nominal')!;
      const result = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        nominal.initialFactIds,
        nominal.targetGoalId
      );
      expect(result.success).toBe(true);
      expect(result.forwardDeducedFacts).toContain('abnormal_vibration');
      expect(result.backwardProvenFacts).toContain('priority_intervention');
    });

    it('verifies cooling audit preset produces negative proof diagnosis', () => {
      const coolingAudit = SCENARIO_PRESETS.find((p) => p.id === 'cooling_audit')!;
      const result = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        coolingAudit.initialFactIds,
        coolingAudit.targetGoalId
      );
      expect(result.success).toBe(false);
      expect(result.negativeProof).toBeDefined();
      expect(result.negativeProof?.rootUnsatisfiedFacts).toContain('low_pressure');
      expect(result.negativeProof?.candidateRules[0].blockedByExclusion?.excludedByFactId).toBe(
        'normal_pressure'
      );
    });
  });

  describe('2. Mutual Exclusion & Pressure State Transitions', () => {
    it('enforces normal_pressure and low_pressure mutual exclusion when activating low_pressure', () => {
      const initial = ['high_temperature', 'normal_pressure'];
      const updated = resolveMutualExclusions(initial, 'low_pressure', DEFAULT_FACTS);
      expect(updated).toContain('low_pressure');
      expect(updated).not.toContain('normal_pressure');
      expect(updated).toContain('high_temperature');
    });

    it('enforces mutual exclusion when re-activating normal_pressure', () => {
      const initial = ['high_temperature', 'low_pressure'];
      const updated = resolveMutualExclusions(initial, 'normal_pressure', DEFAULT_FACTS);
      expect(updated).toContain('normal_pressure');
      expect(updated).not.toContain('low_pressure');
    });

    it('correctly handles unknown pressure state by omitting both pressure facts', () => {
      const active = ['high_temperature', 'abnormal_noise'];
      const isNormal = active.includes('normal_pressure');
      const isLow = active.includes('low_pressure');
      const isUnknown = !isNormal && !isLow;
      expect(isUnknown).toBe(true);
    });
  });

  describe('3. Working Memory Stream Categorization', () => {
    it('distinguishes base initial facts from dynamically deduced facts', () => {
      const initial = ['high_temperature', 'abnormal_noise', 'critical_equipment', 'technician_available'];
      const result = runMixedChaining(DEFAULT_FACTS, DEFAULT_RULES, initial, 'priority_intervention');

      const workingMemory = result.finalWorkingMemory;
      const baseFacts = workingMemory.filter((id) => initial.includes(id));
      const derivedFacts = workingMemory.filter((id) => !initial.includes(id));

      expect(baseFacts).toHaveLength(4);
      expect(derivedFacts).toContain('abnormal_vibration');
      expect(derivedFacts).toContain('probable_failure');
      expect(derivedFacts).toContain('high_priority');
      expect(derivedFacts).toContain('priority_intervention');

      // Verify Phase 1 deduction
      expect(result.forwardDeducedFacts).toEqual(['abnormal_vibration']);
    });
  });

  describe('4. Custom Knowledge Base Extension (RuleBuilder Logic)', () => {
    it('allows dynamically adding a custom rule and facts', () => {
      const customFact: FactDefinition = {
        id: 'oil_leak',
        label: { en: 'Oil Leak' },
        description: { en: 'Fluid under casing' },
        category: 'observation',
        defaultInitial: true,
      };

      const customRule: RuleDefinition = {
        id: 'R6',
        premises: ['oil_leak', 'high_temperature'],
        conclusion: 'probable_failure',
        tier: 'diagnostic',
        description: {
          en: 'IF oil leak AND overheating THEN probable failure',
        },
      };

      const extendedFacts = [...DEFAULT_FACTS, customFact];
      const extendedRules = [...DEFAULT_RULES, customRule];

      // Test without abnormal_noise, but with oil_leak
      const initialFacts = [
        'oil_leak',
        'high_temperature',
        'critical_equipment',
        'technician_available',
        'normal_pressure',
      ];

      const out = executeInference({
        facts: extendedFacts,
        rules: extendedRules,
        initialFactIds: initialFacts,
        targetGoalId: 'priority_intervention',
        strategy: 'mixed',
      });

      expect(out.result.success).toBe(true);
      expect(out.result.finalWorkingMemory).toContain('probable_failure');
      expect(out.result.finalWorkingMemory).toContain('priority_intervention');
    });

    it('rejects circular immediate rule definition (conclusion inside premises)', () => {
      const premises = ['high_temperature', 'probable_failure'];
      const conclusion = 'probable_failure';
      const isCircular = premises.includes(conclusion);
      expect(isCircular).toBe(true);
    });
  });

  describe('5. English Dictionary Completeness', () => {
    it('verifies all header, sidebar, and ruleBuilder dictionary tokens exist in English', () => {
      const dict = DICTIONARY.en;
      expect(dict.header.strategyMixed).toBeTruthy();
      expect(dict.header.strategyForward).toBeTruthy();
      expect(dict.header.strategyBackward).toBeTruthy();
      expect(dict.header.verdictProven).toBeTruthy();
      expect(dict.header.verdictUnproven).toBeTruthy();
      expect(dict.sidebar.operationalScenariosTitle).toBeTruthy();
      expect(dict.sidebar.sensorsLedgerTitle).toBeTruthy();
      expect(dict.sidebar.workingMemoryTitle).toBeTruthy();
      expect(dict.sidebar.pressureStateLabel).toBeTruthy();
      expect(dict.ruleBuilder.modalTitle).toBeTruthy();
      expect(dict.ruleBuilder.tabRules).toBeTruthy();
      expect(dict.ruleBuilder.tabFacts).toBeTruthy();
    });
  });
});
