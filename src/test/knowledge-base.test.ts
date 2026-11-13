import { describe, it, expect } from 'vitest';
import {
  DEFAULT_FACTS,
  DEFAULT_RULES,
  SCENARIO_PRESETS,
  EPISTEMIC_BOUNDARIES_CATALOG,
  DEFAULT_INITIAL_FACT_IDS,
  DEFAULT_TARGET_GOAL_ID,
  getFactById,
  getRuleById,
  getMutuallyExclusiveFacts,
  resolveMutualExclusions,
  getObservations,
  getContextAndResources,
  getIntermediates,
  getGoals,
  getObservationAbstractionRules,
} from '../lib/engine/knowledge-base';
import { DICTIONARY, getTranslation, formatTemplate } from '../lib/i18n';

describe('Phase 2: Knowledge Representation & Bilingual Layer', () => {
  describe('Default Facts Catalog', () => {
    it('contains all 11 canonical domain facts', () => {
      expect(DEFAULT_FACTS).toHaveLength(11);
      const factIds = DEFAULT_FACTS.map((f) => f.id);
      expect(factIds).toContain('high_temperature');
      expect(factIds).toContain('abnormal_noise');
      expect(factIds).toContain('normal_pressure');
      expect(factIds).toContain('low_pressure');
      expect(factIds).toContain('critical_equipment');
      expect(factIds).toContain('technician_available');
      expect(factIds).toContain('abnormal_vibration');
      expect(factIds).toContain('probable_failure');
      expect(factIds).toContain('high_priority');
      expect(factIds).toContain('priority_intervention');
      expect(factIds).toContain('cooling_failure');
    });

    it('has complete labels and descriptions for all facts in English', () => {
      for (const fact of DEFAULT_FACTS) {
        expect(fact.label.en).toBeDefined();
        expect(fact.label.en.trim().length).toBeGreaterThan(0);

        expect(fact.description.en).toBeDefined();
        expect(fact.description.en.trim().length).toBeGreaterThan(0);
      }
    });

    it('enforces bidirectional mutual exclusion between normal_pressure and low_pressure', () => {
      const normalMut = getMutuallyExclusiveFacts('normal_pressure');
      const lowMut = getMutuallyExclusiveFacts('low_pressure');

      expect(normalMut).toContain('low_pressure');
      expect(lowMut).toContain('normal_pressure');
    });

    it('resolves mutual exclusion when activating a conflicting fact', () => {
      const currentActive = ['high_temperature', 'normal_pressure'];
      const updated = resolveMutualExclusions(currentActive, 'low_pressure');

      expect(updated).toContain('low_pressure');
      expect(updated).not.toContain('normal_pressure');
      expect(updated).toContain('high_temperature');
    });

    it('properly categorizes facts into observations, context, intermediates, and goals', () => {
      const observations = getObservations();
      const contextResources = getContextAndResources();
      const intermediates = getIntermediates();
      const goals = getGoals();

      expect(observations.map((f) => f.id)).toEqual([
        'high_temperature',
        'abnormal_noise',
        'normal_pressure',
        'low_pressure',
      ]);

      expect(contextResources.map((f) => f.id)).toEqual([
        'critical_equipment',
        'technician_available',
      ]);

      expect(intermediates.map((f) => f.id)).toEqual([
        'abnormal_vibration',
        'probable_failure',
        'high_priority',
      ]);

      expect(goals.map((f) => f.id)).toEqual([
        'priority_intervention',
        'cooling_failure',
      ]);
    });
  });

  describe('Default Rule Base (R1–R5)', () => {
    it('defines the 5 canonical production rules', () => {
      expect(DEFAULT_RULES).toHaveLength(5);
      const ruleIds = DEFAULT_RULES.map((r) => r.id);
      expect(ruleIds).toEqual(['R1', 'R2', 'R3', 'R4', 'R5']);
    });

    it('verifies R1: high_temperature ∧ abnormal_vibration → probable_failure', () => {
      const r1 = getRuleById('R1');
      expect(r1).toBeDefined();
      expect(r1?.premises).toEqual(['high_temperature', 'abnormal_vibration']);
      expect(r1?.conclusion).toBe('probable_failure');
      expect(r1?.tier).toBe('diagnostic');
    });

    it('verifies R2: probable_failure ∧ critical_equipment → high_priority', () => {
      const r2 = getRuleById('R2');
      expect(r2).toBeDefined();
      expect(r2?.premises).toEqual(['probable_failure', 'critical_equipment']);
      expect(r2?.conclusion).toBe('high_priority');
      expect(r2?.tier).toBe('diagnostic');
    });

    it('verifies R3: high_priority ∧ technician_available → priority_intervention', () => {
      const r3 = getRuleById('R3');
      expect(r3).toBeDefined();
      expect(r3?.premises).toEqual(['high_priority', 'technician_available']);
      expect(r3?.conclusion).toBe('priority_intervention');
      expect(r3?.tier).toBe('dispatch');
    });

    it('verifies R4: abnormal_noise → abnormal_vibration (Phase 1 candidate)', () => {
      const r4 = getRuleById('R4');
      expect(r4).toBeDefined();
      expect(r4?.premises).toEqual(['abnormal_noise']);
      expect(r4?.conclusion).toBe('abnormal_vibration');
      expect(r4?.tier).toBe('sensor_abstraction');

      const abstractionRules = getObservationAbstractionRules();
      expect(abstractionRules.map((r) => r.id)).toContain('R4');
    });

    it('verifies R5: high_temperature ∧ low_pressure → cooling_failure', () => {
      const r5 = getRuleById('R5');
      expect(r5).toBeDefined();
      expect(r5?.premises).toEqual(['high_temperature', 'low_pressure']);
      expect(r5?.conclusion).toBe('cooling_failure');
      expect(r5?.tier).toBe('diagnostic');
    });
  });

  describe('Operational Scenarios Presets', () => {
    it('defines 4 interactive industrial scenarios', () => {
      expect(SCENARIO_PRESETS).toHaveLength(4);
      const scenarioIds = SCENARIO_PRESETS.map((s) => s.id);
      expect(scenarioIds).toEqual([
        'nominal',
        'cooling_audit',
        'cooling_emergency',
        'resource_bottleneck',
      ]);
    });

    it('nominal scenario matches default baseline setup', () => {
      const nominal = SCENARIO_PRESETS.find((s) => s.id === 'nominal')!;
      expect(nominal.targetGoalId).toBe('priority_intervention');
      expect(nominal.defaultStrategy).toBe('mixed');
      expect(nominal.initialFactIds).toEqual(DEFAULT_INITIAL_FACT_IDS);
    });

    it('cooling_audit targets cooling_failure with nominal facts (negative proof)', () => {
      const audit = SCENARIO_PRESETS.find((s) => s.id === 'cooling_audit')!;
      expect(audit.targetGoalId).toBe('cooling_failure');
      expect(audit.initialFactIds).toContain('normal_pressure');
      expect(audit.initialFactIds).not.toContain('low_pressure');
    });

    it('cooling_emergency targets cooling_failure with low_pressure active', () => {
      const emergency = SCENARIO_PRESETS.find((s) => s.id === 'cooling_emergency')!;
      expect(emergency.targetGoalId).toBe('cooling_failure');
      expect(emergency.initialFactIds).toContain('low_pressure');
      expect(emergency.initialFactIds).not.toContain('normal_pressure');
    });

    it('resource_bottleneck disables technician_available', () => {
      const bottleneck = SCENARIO_PRESETS.find((s) => s.id === 'resource_bottleneck')!;
      expect(bottleneck.targetGoalId).toBe('priority_intervention');
      expect(bottleneck.initialFactIds).not.toContain('technician_available');
    });
  });

  describe('Epistemic Boundaries Catalog', () => {
    it('defines all 4 key industrial boundaries', () => {
      expect(EPISTEMIC_BOUNDARIES_CATALOG).toHaveLength(4);
      const ids = EPISTEMIC_BOUNDARIES_CATALOG.map((b) => b.id);
      expect(ids).toContain('physical_cause');
      expect(ids).toContain('technician_competence');
      expect(ids).toContain('latent_cooling');
      expect(ids).toContain('binary_thresholds');
    });

    it('has formal guarantees and practical blind spots in English', () => {
      for (const item of EPISTEMIC_BOUNDARIES_CATALOG) {
        expect(item.formalGuarantee.en).toBeDefined();
        expect(item.practicalBlindSpot.en).toBeDefined();
      }
    });
  });

  describe('English Dictionary Layer', () => {
    it('provides complete English dictionary', () => {
      const en = getTranslation('en');

      expect(en.common.appTitle).toBe('ApexTriage');
      expect(en.header.strategyMixedShort).toBe('Mixed Chaining');
      expect(en.inspector.tabTrace).toBe('Trace & Negative Proof');
    });

    it('formats template strings with variables correctly', () => {
      const template = 'Step {current} of {total}';
      const formatted = formatTemplate(template, { current: 3, total: 10 });
      expect(formatted).toBe('Step 3 of 10');
    });

    it('ensures all dictionary sections are populated in English', () => {
      const enKeys = Object.keys(DICTIONARY.en) as (keyof typeof DICTIONARY.en)[];
      expect(enKeys).toEqual(['common', 'header', 'sidebar', 'canvas', 'inspector', 'ruleBuilder']);

      for (const section of enKeys) {
        const subKeys = Object.keys(DICTIONARY.en[section]);
        expect(subKeys.length).toBeGreaterThan(0);
      }
    });
  });
});
