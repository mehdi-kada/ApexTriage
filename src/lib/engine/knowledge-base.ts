import {
  FactDefinition,
  RuleDefinition,
  ScenarioPreset,
  EpistemicBoundaryItem,
} from './types';

/**
 * Default Industrial Maintenance Facts Catalog
 * Covers base observations, operational context, resource status,
 * intermediate deduced facts, and target diagnostic goals.
 */
export const DEFAULT_FACTS: FactDefinition[] = [
  // --- Raw Sensor Observations ---
  {
    id: 'high_temperature',
    label: {
      en: 'High Temperature (> 85°C)',
    },
    description: {
      en: 'Thermal sensor detecting abnormal overheating of the main machine casing.',
    },
    category: 'observation',
    defaultInitial: true,
  },
  {
    id: 'abnormal_noise',
    label: {
      en: 'Abnormal Noise (> 92 dB)',
    },
    description: {
      en: 'Acoustic sensor recording atypical friction, grinding, or clattering sounds.',
    },
    category: 'observation',
    defaultInitial: true,
  },
  {
    id: 'normal_pressure',
    label: {
      en: 'Normal Pressure (4.5 - 5.5 bar)',
    },
    description: {
      en: 'Hydraulic loop operating within nominal pressure range.',
    },
    category: 'observation',
    defaultInitial: true,
    mutuallyExclusiveWith: ['low_pressure'],
  },
  {
    id: 'low_pressure',
    label: {
      en: 'Low Pressure (< 3.0 bar)',
    },
    description: {
      en: 'Abnormal hydraulic drop indicating leakage, valve bypass, or pump failure.',
    },
    category: 'observation',
    defaultInitial: false,
    mutuallyExclusiveWith: ['normal_pressure'],
  },

  // --- Operational Context ---
  {
    id: 'critical_equipment',
    label: {
      en: 'Critical Equipment (Line A)',
    },
    description: {
      en: 'Bottleneck asset whose unscheduled downtime halts the entire manufacturing line.',
    },
    category: 'context',
    defaultInitial: true,
  },

  // --- Resource Status ---
  {
    id: 'technician_available',
    label: {
      en: 'Technician Available (Day Shift)',
    },
    description: {
      en: 'Certified maintenance technician present on site and ready for immediate dispatch.',
    },
    category: 'resource',
    defaultInitial: true,
  },

  // --- Intermediate Deduced Facts ---
  {
    id: 'abnormal_vibration',
    label: {
      en: 'Abnormal Vibration',
    },
    description: {
      en: 'Vibration amplitude out of tolerance, deduced via sensor abstraction from abnormal noise (R4).',
    },
    category: 'intermediate',
    defaultInitial: false,
  },
  {
    id: 'probable_failure',
    label: {
      en: 'Probable Failure',
    },
    description: {
      en: 'Conjunction of overheating and abnormal vibration confirming active mechanical breakdown.',
    },
    category: 'intermediate',
    defaultInitial: false,
  },
  {
    id: 'high_priority',
    label: {
      en: 'High Priority',
    },
    description: {
      en: 'Probable failure confirmed on an asset classified as operationally critical.',
    },
    category: 'intermediate',
    defaultInitial: false,
  },

  // --- Target Diagnostic Goals ---
  {
    id: 'priority_intervention',
    label: {
      en: 'Priority Intervention',
    },
    description: {
      en: 'Urgent work order dispatched to an available maintenance technician.',
    },
    category: 'goal',
    defaultInitial: false,
  },
  {
    id: 'cooling_failure',
    label: {
      en: 'Cooling Failure',
    },
    description: {
      en: 'Thermal loop breakdown resulting from concurrent high heat and low pressure.',
    },
    category: 'goal',
    defaultInitial: false,
  },
];

/**
 * Default Industrial Maintenance Production Rules Catalog (R1–R5)
 *
 * R1: high_temperature ∧ abnormal_vibration → probable_failure
 * R2: probable_failure ∧ critical_equipment → high_priority
 * R3: high_priority ∧ technician_available → priority_intervention
 * R4: abnormal_noise → abnormal_vibration  (Immediate Sensor Abstraction / Phase 1 candidate)
 * R5: high_temperature ∧ low_pressure → cooling_failure
 */
export const DEFAULT_RULES: RuleDefinition[] = [
  {
    id: 'R1',
    premises: ['high_temperature', 'abnormal_vibration'],
    conclusion: 'probable_failure',
    tier: 'diagnostic',
    description: {
      en: 'IF (high temperature) AND (abnormal vibration) THEN probable failure',
    },
  },
  {
    id: 'R2',
    premises: ['probable_failure', 'critical_equipment'],
    conclusion: 'high_priority',
    tier: 'diagnostic',
    description: {
      en: 'IF (probable failure) AND (critical equipment) THEN high priority',
    },
  },
  {
    id: 'R3',
    premises: ['high_priority', 'technician_available'],
    conclusion: 'priority_intervention',
    tier: 'dispatch',
    description: {
      en: 'IF (high priority) AND (technician available) THEN priority intervention',
    },
  },
  {
    id: 'R4',
    premises: ['abnormal_noise'],
    conclusion: 'abnormal_vibration',
    tier: 'sensor_abstraction',
    description: {
      en: 'IF (abnormal noise) THEN abnormal vibration [Phase 1: Immediate Sensor Abstraction]',
    },
  },
  {
    id: 'R5',
    premises: ['high_temperature', 'low_pressure'],
    conclusion: 'cooling_failure',
    tier: 'diagnostic',
    description: {
      en: 'IF (high temperature) AND (low pressure) THEN cooling failure',
    },
  },
];

/**
 * Baseline default active facts for nominal maintenance triage
 */
export const DEFAULT_INITIAL_FACT_IDS: string[] = [
  'high_temperature',
  'abnormal_noise',
  'critical_equipment',
  'technician_available',
  'normal_pressure',
];

export const DEFAULT_TARGET_GOAL_ID = 'priority_intervention';

/**
 * 4 Operational Scenarios for Interactive Triage & Demonstration
 */
export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'nominal',
    name: {
      en: 'Nominal Maintenance Triage (Baseline)',
    },
    description: {
      en: 'Standard plant operating conditions: 5 active initial facts (High Temperature, Abnormal Noise, Critical Equipment, Technician Available, Normal Pressure). Demonstrates mixed chaining efficiency: R4 enriches working memory (Phase 1), then backward chaining resolves R3 -> R2 -> R1 without expanding the vibration branch (Phase 2).',
    },
    initialFactIds: [
      'high_temperature',
      'abnormal_noise',
      'critical_equipment',
      'technician_available',
      'normal_pressure',
    ],
    targetGoalId: 'priority_intervention',
    defaultStrategy: 'mixed',
  },
  {
    id: 'cooling_audit',
    name: {
      en: 'Cooling Subsystem Audit (Negative Proof)',
    },
    description: {
      en: 'Examination of the Cooling Failure goal under nominal plant conditions. Demonstrates negative proof: R5 fails because premise "low pressure" is false (blocked by active "normal pressure").',
    },
    initialFactIds: [
      'high_temperature',
      'abnormal_noise',
      'critical_equipment',
      'technician_available',
      'normal_pressure',
    ],
    targetGoalId: 'cooling_failure',
    defaultStrategy: 'mixed',
  },
  {
    id: 'cooling_emergency',
    name: {
      en: 'What-If: Cooling Emergency',
    },
    description: {
      en: 'Simulation of sudden hydraulic pressure drop (low pressure = true, normal pressure = false). R5 is verified immediately by conjunction of high temperature and low pressure.',
    },
    initialFactIds: [
      'high_temperature',
      'abnormal_noise',
      'critical_equipment',
      'technician_available',
      'low_pressure',
    ],
    targetGoalId: 'cooling_failure',
    defaultStrategy: 'mixed',
  },
  {
    id: 'resource_bottleneck',
    name: {
      en: 'What-If: Resource Bottleneck (No Technician)',
    },
    description: {
      en: 'All sensors report an emergency, but no technician is available. "High Priority" is established via R2, but priority intervention (R3) cannot be dispatched.',
    },
    initialFactIds: [
      'high_temperature',
      'abnormal_noise',
      'critical_equipment',
      'normal_pressure',
    ],
    targetGoalId: 'priority_intervention',
    defaultStrategy: 'mixed',
  },
];

/**
 * Epistemic & Operational Boundaries Catalog
 * Formal Propositional Guarantees vs Real-World Maintenance Blind Spots
 */
export const EPISTEMIC_BOUNDARIES_CATALOG: EpistemicBoundaryItem[] = [
  {
    id: 'physical_cause',
    title: {
      en: 'Root Physical Cause & Vibration Spectrum',
    },
    category: 'physical_cause',
    severity: 'warning',
    affectedFactIds: ['abnormal_noise', 'abnormal_vibration', 'probable_failure'],
    formalGuarantee: {
      en: 'R4 and R1 formally guarantee "probable failure" whenever overheating and abnormal noise coexist.',
    },
    practicalBlindSpot: {
      en: 'Propositional logic cannot discern whether the cause is bearing spalling, shaft misalignment, structural resonance, or lubrication breakdown. Practical diagnostics require FFT vibrational spectrum analysis.',
    },
  },
  {
    id: 'technician_competence',
    title: {
      en: 'Technician Qualification, Tooling & Safety Protocols',
    },
    category: 'technician_competence',
    severity: 'critical',
    affectedFactIds: ['technician_available', 'priority_intervention'],
    formalGuarantee: {
      en: 'R3 formally validates "priority intervention" solely based on the boolean fact that a technician is present.',
    },
    practicalBlindSpot: {
      en: 'Physical availability does not guarantee required certifications (high voltage, heavy mechanical, high-pressure hydraulics), nor the availability of spare parts, PPE, or execution of LOTO (Lockout/Tagout) safety procedures.',
    },
  },
  {
    id: 'latent_cooling',
    title: {
      en: 'Latent Cooling Failures & Heat Exchanger Degradation',
    },
    category: 'latent_failure',
    severity: 'warning',
    affectedFactIds: ['normal_pressure', 'low_pressure', 'cooling_failure'],
    formalGuarantee: {
      en: 'R5 only diagnoses cooling failure if pressure is low (< 3.0 bar). A normal pressure reading formally clears the circuit.',
    },
    practicalBlindSpot: {
      en: 'Normal pressure does not preclude severely fouled radiator fins, scaled heat exchanger surfaces, or an inoperative secondary cooling fan, which maintain fluid pressure but fail to transfer thermal energy.',
    },
  },
  {
    id: 'binary_thresholds',
    title: {
      en: 'Binary Threshold Rigidity & Dynamic Gradient Blindness',
    },
    category: 'binary_rigidity',
    severity: 'info',
    affectedFactIds: ['high_temperature', 'abnormal_noise', 'normal_pressure', 'low_pressure'],
    formalGuarantee: {
      en: 'Strict discretization of continuous physical variables into boolean states (e.g., Temp > 85°C = TRUE, else FALSE).',
    },
    practicalBlindSpot: {
      en: 'A temperature of 84.8°C with a sharp gradient of +3°C/min is classified as "normal", completely masking an impending thermal runaway until the strict discrete cutoff is breached.',
    },
  },
];

// ============================================================================
// Knowledge Base Query & Sanitation Utility Functions
// ============================================================================

/**
 * Retrieve a fact definition by ID from the default catalog or a custom base
 */
export function getFactById(
  id: string,
  customFacts: FactDefinition[] = DEFAULT_FACTS
): FactDefinition | undefined {
  return customFacts.find((f) => f.id === id);
}

/**
 * Retrieve a rule definition by ID from the default catalog or a custom base
 */
export function getRuleById(
  id: string,
  customRules: RuleDefinition[] = DEFAULT_RULES
): RuleDefinition | undefined {
  return customRules.find((r) => r.id === id);
}

/**
 * Retrieve fact IDs mutually exclusive with the given fact
 */
export function getMutuallyExclusiveFacts(
  factId: string,
  customFacts: FactDefinition[] = DEFAULT_FACTS
): string[] {
  const fact = getFactById(factId, customFacts);
  const direct = fact?.mutuallyExclusiveWith ?? [];
  const reverse = customFacts
    .filter((f) => f.mutuallyExclusiveWith?.includes(factId))
    .map((f) => f.id);
  return Array.from(new Set([...direct, ...reverse]));
}

/**
 * Enforce mutual exclusion when activating a new fact.
 * If `activatedFactId` is added, any fact mutually exclusive with it is removed.
 */
export function resolveMutualExclusions(
  activeFactIds: string[],
  activatedFactId: string,
  customFacts: FactDefinition[] = DEFAULT_FACTS
): string[] {
  const mutuallyExclusive = getMutuallyExclusiveFacts(activatedFactId, customFacts);
  const filtered = activeFactIds.filter((id) => !mutuallyExclusive.includes(id));
  if (!filtered.includes(activatedFactId)) {
    filtered.push(activatedFactId);
  }
  return filtered;
}

/**
 * Filter facts by category
 */
export function getFactsByCategory(
  category: FactDefinition['category'],
  customFacts: FactDefinition[] = DEFAULT_FACTS
): FactDefinition[] {
  return customFacts.filter((f) => f.category === category);
}

export function getObservations(customFacts: FactDefinition[] = DEFAULT_FACTS): FactDefinition[] {
  return getFactsByCategory('observation', customFacts);
}

export function getContextAndResources(customFacts: FactDefinition[] = DEFAULT_FACTS): FactDefinition[] {
  return customFacts.filter((f) => f.category === 'context' || f.category === 'resource');
}

export function getIntermediates(customFacts: FactDefinition[] = DEFAULT_FACTS): FactDefinition[] {
  return getFactsByCategory('intermediate', customFacts);
}

export function getGoals(customFacts: FactDefinition[] = DEFAULT_FACTS): FactDefinition[] {
  return getFactsByCategory('goal', customFacts);
}

/**
 * Rules that perform sensor abstraction (Phase 1 candidate rules).
 * In mixed chaining, Phase 1 immediately identifies rules whose premises are
 * directly satisfied by initial sensor observations (such as R4).
 */
export function getObservationAbstractionRules(
  rules: RuleDefinition[] = DEFAULT_RULES
): RuleDefinition[] {
  return rules.filter((r) => r.tier === 'sensor_abstraction');
}
