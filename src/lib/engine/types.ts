export type Language = 'en';

export type FactCategory = 'observation' | 'context' | 'resource' | 'intermediate' | 'goal';

export type InferenceStrategy = 'mixed' | 'forward' | 'backward';

export type ReasoningPhase = 'forward_immediate' | 'forward_saturation' | 'backward_goal';

export type StepActionType =
  | 'fact_verified'
  | 'rule_evaluated'
  | 'rule_fired'
  | 'goal_expanded'
  | 'subgoal_proven'
  | 'subgoal_failed';

export type RuleTier = 'sensor_abstraction' | 'diagnostic' | 'dispatch';

export type SubGoalStatus = 'initial_fact' | 'deduced_phase1' | 'proven_backward' | 'unproven';

export type EpistemicSeverity = 'info' | 'warning' | 'critical';

export type EpistemicCategory = 'physical_cause' | 'technician_competence' | 'latent_failure' | 'binary_rigidity';

export interface FactDefinition {
  id: string;
  label: Record<Language, string>;
  description: Record<Language, string>;
  category: FactCategory;
  defaultInitial: boolean;
  mutuallyExclusiveWith?: string[];
}

export interface RuleDefinition {
  id: string;
  premises: string[]; // Conjunction (AND) of Fact IDs
  conclusion: string; // Deduced Fact ID
  description: Record<Language, string>;
  tier: RuleTier;
}

export interface ReasoningStep {
  stepNumber: number;
  phase: ReasoningPhase;
  action: StepActionType;
  ruleId?: string;
  targetFactId?: string;
  supportingFactIds: string[];
  missingFactIds?: string[];
  explanation: Record<Language, string>;
  workingFactsSnapshot: string[];
  forwardDeducedSnapshot: string[];
  backwardProvenSnapshot: string[];
  failedFactsSnapshot: string[];
  activeNodeIds: string[];
}

export interface SubGoalNode {
  id: string;
  factId: string;
  status: SubGoalStatus;
  expandedViaRuleId?: string;
  children: SubGoalNode[];
  explanation: Record<Language, string>;
}

export interface ScenarioPreset {
  id: string;
  name: Record<Language, string>;
  description: Record<Language, string>;
  initialFactIds: string[];
  targetGoalId: string;
  defaultStrategy: InferenceStrategy;
}

export interface CandidateRuleFailure {
  ruleId: string;
  conclusion: string;
  premises: string[];
  satisfiedPremises: string[];
  unsatisfiedPremises: string[];
  blockedByExclusion?: {
    factId: string;
    excludedByFactId: string;
  };
}

export interface NegativeProofDiagnosis {
  targetGoalId: string;
  candidateRules: CandidateRuleFailure[];
  rootUnsatisfiedFacts: string[];
  summary: Record<Language, string>;
}

export interface StrategyMetrics {
  totalSteps: number;
  rulesEvaluated: number;
  rulesFired: number;
  maxSubGoalDepth: number;
  offGoalDeductions: number;
  executionTimeMs: number;
}

export interface InferenceResult {
  strategy: InferenceStrategy;
  targetGoalId: string;
  success: boolean;
  steps: ReasoningStep[];
  subGoalTree?: SubGoalNode;
  finalWorkingMemory: string[];
  forwardDeducedFacts: string[];
  backwardProvenFacts: string[];
  failedFacts: string[];
  negativeProof?: NegativeProofDiagnosis;
  metrics: StrategyMetrics;
}

export interface StrategyComparison {
  targetGoalId: string;
  mixed: InferenceResult;
  forward: InferenceResult;
  backward: InferenceResult;
}

export interface EpistemicBoundaryItem {
  id: string;
  title: Record<Language, string>;
  category: EpistemicCategory;
  formalGuarantee: Record<Language, string>;
  practicalBlindSpot: Record<Language, string>;
  severity: EpistemicSeverity;
  affectedFactIds: string[];
}

export interface EpistemicAnalysis {
  guarantees: Record<Language, string>[];
  boundaries: EpistemicBoundaryItem[];
  sensorAlerts: {
    factId: string;
    note: Record<Language, string>;
  }[];
}

export interface InferenceEngineInput {
  facts?: FactDefinition[];
  rules?: RuleDefinition[];
  initialFactIds: string[];
  targetGoalId: string;
  strategy: InferenceStrategy;
}
