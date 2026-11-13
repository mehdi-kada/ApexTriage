import { Language } from './engine/types';

export interface Translations {
  common: {
    appTitle: string;
    appSubtitle: string;
    systemBadge: string;
    loading: string;
    reset: string;
    cancel: string;
    save: string;
    close: string;
    apply: string;
    all: string;
    edit: string;
    delete: string;
    version: string;
  };
  header: {
    brandSubtitle: string;
    strategyLabel: string;
    strategyMixed: string;
    strategyMixedShort: string;
    strategyForward: string;
    strategyForwardShort: string;
    strategyBackward: string;
    strategyBackwardShort: string;
    targetGoalLabel: string;
    selectGoalPlaceholder: string;
    timelineStep: string;
    verdictProven: string;
    verdictUnproven: string;
    verdictEvaluating: string;
    play: string;
    pause: string;
    stepForward: string;
    stepBackward: string;
    stepToStart: string;
    stepToEnd: string;
    themeLight: string;
    themeDark: string;
    rulesEditorBtn: string;
    stepWord: string;
    initializing: string;
  };
  sidebar: {
    operationalScenariosTitle: string;
    scenariosSubtitle: string;
    sensorsLedgerTitle: string;
    sensorsLedgerSubtitle: string;
    contextResourcesTitle: string;
    contextResourcesSubtitle: string;
    workingMemoryTitle: string;
    workingMemorySubtitle: string;
    initialBaseFacts: string;
    derivedFacts: string;
    emptyMemory: string;
    pressureStateLabel: string;
    pressureNormal: string;
    pressureLow: string;
    pressureUnknown: string;
    mutuallyExclusiveNote: string;
    factActive: string;
    factInactive: string;
    sourceTag: string;
    presetsCount: string;
    activeCount: string;
    pressureSensorOff: string;
    observationSensorsTitle: string;
    noNewDeductions: string;
    awaitingEngine: string;
    baseTag: string;
  };
  canvas: {
    topologyTitle: string;
    tabGraph: string;
    tabTree: string;
    treeMixedToggle: string;
    treeBackwardToggle: string;
    treeDepthBadge: string;
    legendTitle: string;
    legendInitial: string;
    legendPhase1: string;
    legendPhase2: string;
    legendBlocked: string;
    legendUnvisited: string;
    zoomIn: string;
    zoomOut: string;
    fitView: string;
    andLogicGate: string;
  };
  inspector: {
    tabTrace: string;
    tabBenchmark: string;
    tabEpistemic: string;
    traceTitle: string;
    traceSubtitle: string;
    verdictEstablished: string;
    verdictFailed: string;
    phase1Header: string;
    phase2Header: string;
    phaseSaturationHeader: string;
    stepNumberLabel: string;
    stepActionLabel: string;
    ruleLabel: string;
    premisesCheck: string;
    satisfiedPremises: string;
    missingPremises: string;
    workingMemorySnapshot: string;
    negativeProofTitle: string;
    negativeProofSubtitle: string;
    negativeProofCause: string;
    negativeProofBlockedBy: string;
    benchmarkTitle: string;
    benchmarkSubtitle: string;
    metricLabel: string;
    colMixed: string;
    colForward: string;
    colBackward: string;
    metricTotalSteps: string;
    metricRulesEvaluated: string;
    metricRulesFired: string;
    metricMaxDepth: string;
    metricOffGoalDeductions: string;
    metricExecutionTime: string;
    benchmarkSynthesisTitle: string;
    benchmarkSynthesisBody: string;
    epistemicTitle: string;
    epistemicSubtitle: string;
    formalGuaranteesTitle: string;
    blindSpotsTitle: string;
    sensorAlertsTitle: string;
    severityInfo: string;
    severityWarning: string;
    severityCritical: string;
    logicLabel: string;
    realityLabel: string;
    affectedFacts: string;
    ruleWord: string;
    activeMemory: string;
    activeTag: string;
  };
  ruleBuilder: {
    modalTitle: string;
    modalSubtitle: string;
    tabRules: string;
    tabFacts: string;
    newRuleBtn: string;
    newFactBtn: string;
    ruleIdLabel: string;
    ruleTierLabel: string;
    tierSensor: string;
    tierDiagnostic: string;
    tierDispatch: string;
    premisesLabel: string;
    conclusionLabel: string;
    descLabel: string;
    factIdLabel: string;
    factCategoryLabel: string;
    factDefaultInitialLabel: string;
    factLabel: string;
    factDesc: string;
    factMutualExclusionLabel: string;
    submitRule: string;
    submitFact: string;
    existingRulesTitle: string;
    existingFactsTitle: string;
    resetToDefaultBtn: string;
    resetConfirmText: string;
    errRuleIdRequired: string;
    errRuleExists: string;
    errPremiseRequired: string;
    errConclusionRequired: string;
    errConclusionInPremises: string;
    errFactIdRequired: string;
    errFactExists: string;
    errLabelRequired: string;
    optionalSuffix: string;
    noExclusion: string;
    selectedCount: string;
    ifWord: string;
    baseTag: string;
    customTag: string;
  };
}

export const DICTIONARY: Record<Language, Translations> = {
  en: {
    common: {
      appTitle: 'ApexTriage',
      appSubtitle: 'Industrial Maintenance Expert System & Mixed-Chaining Workbench',
      systemBadge: 'Mixed-Chaining Engine',
      loading: 'Computing inference engine...',
      reset: 'Reset',
      cancel: 'Cancel',
      save: 'Save',
      close: 'Close',
      apply: 'Apply',
      all: 'All',
      edit: 'Edit',
      delete: 'Delete',
      version: 'v1.0.0',
    },
    header: {
      brandSubtitle: 'Expert System & Visual Reasoning Workbench',
      strategyLabel: 'Reasoning Mode',
      strategyMixed: 'Mixed Chaining (Immediate Phase 1 + Goal-Directed Phase 2)',
      strategyMixedShort: 'Mixed Chaining',
      strategyForward: 'Pure Forward Chaining (Fact Saturation)',
      strategyForwardShort: 'Forward Chaining',
      strategyBackward: 'Pure Backward Chaining (Recursive Sub-goals)',
      strategyBackwardShort: 'Backward Chaining',
      targetGoalLabel: 'Target Diagnostic Goal',
      selectGoalPlaceholder: 'Select a diagnostic goal...',
      timelineStep: 'Step {current} of {total}',
      verdictProven: 'PROVEN',
      verdictUnproven: 'UNPROVEN',
      verdictEvaluating: 'EVALUATING',
      play: 'Play trace',
      pause: 'Pause trace',
      stepForward: 'Next step',
      stepBackward: 'Previous step',
      stepToStart: 'First step',
      stepToEnd: 'Last step',
      themeLight: 'Light Theme',
      themeDark: 'Dark Theme',
      rulesEditorBtn: 'Knowledge Base',
      stepWord: 'Step',
      initializing: 'Initializing',
    },
    sidebar: {
      operationalScenariosTitle: 'OPERATIONAL SCENARIOS',
      scenariosSubtitle: 'Pre-configured plant conditions for workbench evaluation',
      sensorsLedgerTitle: 'SENSOR TELEMETRY LEDGER',
      sensorsLedgerSubtitle: 'Continuous physical signals discretized into boolean facts',
      contextResourcesTitle: 'CONTEXT & RESOURCES',
      contextResourcesSubtitle: 'Asset criticality and maintenance crew readiness',
      workingMemoryTitle: 'WORKING MEMORY (FACTS)',
      workingMemorySubtitle: 'Active ledger of observed and deduced facts',
      initialBaseFacts: 'Initial Facts (Observations)',
      derivedFacts: 'Derived Facts (Inference)',
      emptyMemory: 'Working memory is currently empty.',
      pressureStateLabel: 'Hydraulic Pressure State',
      pressureNormal: 'Normal (4.5 - 5.5 bar)',
      pressureLow: 'Low (< 3.0 bar)',
      pressureUnknown: 'Unset / Sensor Offline',
      mutuallyExclusiveNote: 'Mutual exclusion: {other}',
      factActive: 'Active',
      factInactive: 'Inactive',
      sourceTag: 'Deduced via {ruleId} · {phase}',
      presetsCount: '{count} PRESETS',
      activeCount: 'ACTIVE',
      pressureSensorOff: 'Sensor OFF',
      observationSensorsTitle: 'Acoustic & Thermal Sensors',
      noNewDeductions: 'No new deduction at this step.',
      awaitingEngine: 'Waiting for the engine to start...',
      baseTag: 'BASE',
    },
    canvas: {
      topologyTitle: 'REASONING TOPOLOGY',
      tabGraph: 'AND/OR Inference Graph',
      tabTree: 'Sub-Goal Decomposition Tree',
      treeMixedToggle: 'Mixed Chaining (Depth 3)',
      treeBackwardToggle: 'Pure Backward (Depth 4)',
      treeDepthBadge: 'Max depth: {depth}',
      legendTitle: 'MATTE LEGEND',
      legendInitial: 'Initial Fact (Observed)',
      legendPhase1: 'Phase 1 Deduction (Forward Sweep)',
      legendPhase2: 'Phase 2 Sub-Goal (Backward)',
      legendBlocked: 'Blocked / Missing Premise',
      legendUnvisited: 'Unvisited / Inactive',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      fitView: 'Fit view',
      andLogicGate: 'AND Gate (Conjunction)',
    },
    inspector: {
      tabTrace: 'Trace & Negative Proof',
      tabBenchmark: 'Strategy Benchmark',
      tabEpistemic: 'Epistemic Boundaries',
      traceTitle: 'ENGINE EXECUTION TRACE',
      traceSubtitle: 'Chronological step-by-step history of deductions and sub-goals',
      verdictEstablished: 'Goal formally established in working memory',
      verdictFailed: 'Target goal cannot be established with current facts',
      phase1Header: 'PHASE 1: IMMEDIATE FORWARD SWEEP (SENSOR ABSTRACTION)',
      phase2Header: 'PHASE 2: GOAL-DIRECTED BACKWARD RESOLUTION',
      phaseSaturationHeader: 'FORWARD PROPAGATION TO SATURATION',
      stepNumberLabel: 'Step {step}',
      stepActionLabel: 'Action',
      ruleLabel: 'Evaluated rule',
      premisesCheck: 'Premises evaluation',
      satisfiedPremises: 'Satisfied premises',
      missingPremises: 'Missing premises',
      workingMemorySnapshot: 'Working Memory State',
      negativeProofTitle: 'NEGATIVE PROOF DIAGNOSIS',
      negativeProofSubtitle: 'Structural analysis of goal derivation blockage',
      negativeProofCause: 'Unsatisfied premise(s):',
      negativeProofBlockedBy: 'Blocked by mutual exclusion with {fact}',
      benchmarkTitle: 'STRATEGY BENCHMARK COMPARISON',
      benchmarkSubtitle: 'Evaluation of the 3 inference paradigms on current topology',
      metricLabel: 'Algorithmic Indicator',
      colMixed: 'Mixed Chaining',
      colForward: 'Pure Forward',
      colBackward: 'Pure Backward',
      metricTotalSteps: 'Total Steps',
      metricRulesEvaluated: 'Rules Evaluated (Attempts)',
      metricRulesFired: 'Rules Fired (Successes)',
      metricMaxDepth: 'Max Tree Depth',
      metricOffGoalDeductions: 'Off-Goal Deductions',
      metricExecutionTime: 'Engine Execution Time',
      benchmarkSynthesisTitle: 'Industrial Synthesis & Domain Fit',
      benchmarkSynthesisBody: 'In fast-paced industrial triage, Pure Forward Chaining clutters working memory with off-goal deductions before answering the urgent dispatch question, whereas Pure Backward Chaining blindly explores low-level sensor details down to raw leaves. ApexTriage\'s Mixed Chaining performs an initial forward sweep on immediate sensor abstraction rules (R4: Noise -> Vibration), cutting backward recursion depth from 4 down to 3 steps and averting sub-goal explosion.',
      epistemicTitle: 'EPISTEMIC & OPERATIONAL BOUNDARIES',
      epistemicSubtitle: 'Formal propositional guarantees vs. physical maintenance realities',
      formalGuaranteesTitle: 'Formal Propositional Guarantees',
      blindSpotsTitle: 'Maintenance Blind Spots & Latent Risks',
      sensorAlertsTitle: 'Active Sensor Epistemic Alerts',
      severityInfo: 'Nominal / Advisory',
      severityWarning: 'Operational Warning',
      severityCritical: 'Major Risk / High-Voltage Procedure',
      logicLabel: 'LOGIC:',
      realityLabel: 'REALITY:',
      affectedFacts: 'Affected facts:',
      ruleWord: 'Rule',
      activeMemory: 'Active memory ({count} facts)',
      activeTag: 'ACTIVE',
    },
    ruleBuilder: {
      modalTitle: 'KNOWLEDGE BASE BUILDER',
      modalSubtitle: 'Add custom facts and production rules (IF... THEN)',
      tabRules: 'Production Rules',
      tabFacts: 'Facts Catalog',
      newRuleBtn: 'Create Rule',
      newFactBtn: 'Create Fact',
      ruleIdLabel: 'Rule ID (e.g., R6)',
      ruleTierLabel: 'Functional Tier',
      tierSensor: 'Sensor Abstraction (Phase 1 eligible)',
      tierDiagnostic: 'Diagnostic Junction (Phase 2)',
      tierDispatch: 'Operational Dispatch / Triage',
      premisesLabel: 'Premises (AND conjunction)',
      conclusionLabel: 'Conclusion (Deduced Fact)',
      descLabel: 'Rule Description (Optional)',
      factIdLabel: 'Fact ID (snake_case, e.g., high_current)',
      factCategoryLabel: 'Fact Category',
      factDefaultInitialLabel: 'Active by default in nominal scenario',
      factLabel: 'Fact Label',
      factDesc: 'Detailed Description (Optional)',
      factMutualExclusionLabel: 'Mutual exclusion with another fact',
      submitRule: 'Add Rule to Engine',
      submitFact: 'Add Fact to Catalog',
      existingRulesTitle: 'Current Rules in Engine',
      existingFactsTitle: 'Current Facts Declared',
      resetToDefaultBtn: 'Restore Default Knowledge Base',
      resetConfirmText: 'Are you sure you want to restore the default 5 production rules and 11 domain facts?',
      errRuleIdRequired: 'Rule identifier is required.',
      errRuleExists: 'A rule with identifier {id} already exists.',
      errPremiseRequired: 'Select at least one premise.',
      errConclusionRequired: 'Select a conclusion fact.',
      errConclusionInPremises: 'The conclusion cannot be one of the premises (tautology / immediate cycle).',
      errFactIdRequired: 'Fact identifier is required (lowercase letters, digits, underscores).',
      errFactExists: 'A fact with ID "{id}" already exists.',
      errLabelRequired: 'Fact label is required.',
      optionalSuffix: '(Optional)',
      noExclusion: 'No exclusion',
      selectedCount: '{count} selected',
      ifWord: 'IF',
      baseTag: 'BASE',
      customTag: 'CUSTOM',
    },
  },
};

/**
 * Retrieve dictionary for a given language
 */
export function getTranslation(lang: Language = 'en'): Translations {
  return DICTIONARY[lang] ?? DICTIONARY.en;
}

/**
 * Format string with placeholder replacements e.g. "Step {current} of {total}"
 */
export function formatTemplate(
  template: string,
  variables: Record<string, string | number>
): string {
  let result = template;
  for (const [key, val] of Object.entries(variables)) {
    result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), String(val));
  }
  return result;
}
