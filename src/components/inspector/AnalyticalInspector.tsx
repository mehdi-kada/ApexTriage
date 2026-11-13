'use client';

import React, { useState, useMemo } from 'react';
import {
  InferenceStrategy,
  FactDefinition,
  RuleDefinition,
  InferenceResult,
  StrategyComparison,
  EpistemicAnalysis,
  ReasoningStep,
} from '@/lib/engine/types';
import { deriveOperationalVerdict } from '@/lib/engine/decision-summary';
import {
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';

export interface AnalyticalInspectorProps {
  strategy: InferenceStrategy;
  targetGoalId: string;
  facts: FactDefinition[];
  rules: RuleDefinition[];
  currentStepIndex: number;
  onSelectStep: (stepIndex: number) => void;
  inferenceResult: InferenceResult;
  comparison: StrategyComparison;
  epistemic: EpistemicAnalysis;
}

type InspectorTab = 'trace' | 'benchmark' | 'epistemic';

const ACTION_LABELS: Record<string, string> = {
  fact_verified: 'Verified',
  rule_evaluated: 'Check Rule',
  rule_fired: 'Rule Fired',
  goal_expanded: 'Expand Goal',
  subgoal_proven: 'Proven',
  subgoal_failed: 'Blocked',
};

export function buildBenchmarkSynthesis(
  comparison: StrategyComparison,
  goalLabel: string
): string {
  const { mixed, forward, backward } = comparison;
  const m = mixed.metrics;
  const f = forward.metrics;
  const b = backward.metrics;

  if (mixed.success && backward.success && m.maxSubGoalDepth < b.maxSubGoalDepth) {
    const forwardDetail =
      f.offGoalDeductions > 0
        ? `adds ${f.offGoalDeductions} off-goal deduction(s) to working memory (vs ${m.offGoalDeductions} in Mixed)`
        : 'produces 0 extra facts here only because unrelated rules stay inactive under current observations';
    return `Mixed Chaining proves "${goalLabel}" at Depth ${m.maxSubGoalDepth} (vs Depth ${b.maxSubGoalDepth} in Pure Backward) using ${m.rulesEvaluated} rule checks, because Phase 1 pre-deduces sensor abstractions before backward search starts. Pure Forward evaluates ${f.rulesEvaluated} rules across passes and ${forwardDetail}; its trace has fewer entries (${f.totalSteps} vs ${m.totalSteps}) only because forward steps omit sub-goal expansion and leaf-verification logs.`;
  }

  if (f.offGoalDeductions > m.offGoalDeductions) {
    const statusLabel = mixed.success ? 'proven' : 'unproven';
    return `On "${goalLabel}" (${statusLabel}), Pure Forward evaluates ${f.rulesEvaluated} rules and adds ${f.offGoalDeductions} off-goal deduction(s) to working memory. Mixed Chaining limits forward work to ${m.rulesEvaluated} rule check(s) (${m.offGoalDeductions} Phase-1 deduction(s)), while Pure Backward evaluates ${b.rulesEvaluated} rule(s) with 0 off-goal deductions.`;
  }

  if (mixed.success && backward.success && m.maxSubGoalDepth === b.maxSubGoalDepth) {
    return `No Phase-1 sensor-abstraction rules sit on the "${goalLabel}" proof path, so Mixed and Pure Backward both prove it at Depth ${m.maxSubGoalDepth}. Pure Backward uses ${b.rulesEvaluated} rule check(s) with 0 extra facts; Mixed uses ${m.rulesEvaluated} rule check(s) (${m.offGoalDeductions} Phase-1 extra fact(s)), and Pure Forward uses ${f.rulesEvaluated} rule check(s) (${f.offGoalDeductions} extra fact(s)).`;
  }

  return `Goal "${goalLabel}" is ${mixed.success ? 'proven' : 'unproven'}: Mixed evaluates ${m.rulesEvaluated} rule(s) (${m.offGoalDeductions} extra fact(s)), Pure Forward evaluates ${f.rulesEvaluated} (${f.offGoalDeductions} extra fact(s)), and Pure Backward evaluates ${b.rulesEvaluated} (${b.offGoalDeductions} extra fact(s)).`;
}

export const AnalyticalInspector: React.FC<AnalyticalInspectorProps> = ({
  strategy,
  targetGoalId,
  facts,
  currentStepIndex,
  onSelectStep,
  inferenceResult,
  comparison,
  epistemic,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('trace');

  const operationalVerdict = useMemo(
    () =>
      deriveOperationalVerdict({
        targetGoalId,
        facts,
        strategy,
        isGoalProven: inferenceResult.success,
        isEvaluating: false,
        workingFactIds: inferenceResult.finalWorkingMemory,
      }),
    [
      targetGoalId,
      facts,
      strategy,
      inferenceResult.success,
      inferenceResult.finalWorkingMemory,
    ]
  );

  const getFactLabel = (factId: string) =>
    facts.find((f) => f.id === factId)?.label ?? factId;

  // Group steps by reasoning phase
  const groupedSteps = useMemo(() => {
    const phase1: ReasoningStep[] = [];
    const phase2: ReasoningStep[] = [];
    const saturation: ReasoningStep[] = [];

    inferenceResult.steps.forEach((step) => {
      if (step.phase === 'forward_immediate') {
        phase1.push(step);
      } else if (step.phase === 'backward_goal') {
        phase2.push(step);
      } else {
        saturation.push(step);
      }
    });

    return { phase1, phase2, saturation };
  }, [inferenceResult.steps]);

  return (
    <aside className="h-full flex flex-col min-h-0 bg-canvas text-primary select-none overflow-hidden">
      {/* ----------------------------------------------------------- */}
      {/* 1. Clean Pill Tab Bar                                       */}
      {/* ----------------------------------------------------------- */}
      <div className="shrink-0 px-5 pt-4 pb-3 border-b border-hairline bg-canvas flex items-center gap-1.5 text-xs">
        {(
          [
            { id: 'trace', label: 'Trace & Proof' },
            { id: 'benchmark', label: 'Strategy Compare' },
            { id: 'epistemic', label: 'AI Limits' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-full transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-surface text-primary font-semibold shadow-sm'
                : 'text-muted hover:text-primary hover:bg-surface/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ----------------------------------------------------------- */}
      {/* 2. Scrollable Body Content per Tab                          */}
      {/* ----------------------------------------------------------- */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-7">
        {/* ========================================================= */}
        {/* TAB 1: EXECUTION TRACE & NEGATIVE PROOF                   */}
        {/* ========================================================= */}
        {activeTab === 'trace' && (
          <div className="space-y-7">
            {/* Containerless Target Goal Verdict Summary */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted truncate">
                  {getFactLabel(targetGoalId)}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1.5 shrink-0 ${
                    inferenceResult.success
                      ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                      : 'bg-red-500/12 text-red-600 dark:text-red-400'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full inline-block ${
                      inferenceResult.success ? 'bg-emerald-500' : 'bg-red-500'
                    }`}
                  />
                  <span>{inferenceResult.success ? 'Proven' : 'Unproven'}</span>
                </span>
              </div>
              <div
                className={`text-[15px] font-semibold leading-snug ${
                  operationalVerdict.tone === 'proven'
                    ? 'text-primary'
                    : operationalVerdict.tone === 'hold'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {operationalVerdict.headline}
              </div>
              <p className="text-xs text-secondary leading-relaxed">
                {operationalVerdict.detail}
              </p>
            </div>

            {/* Negative Proof Diagnosis (Soft tinted block, no borders) */}
            {!inferenceResult.success && inferenceResult.negativeProof && (
              <div className="p-4 rounded-2xl bg-red-500/8 space-y-3 text-xs">
                <div className="flex items-center gap-2 text-red-600 dark:text-red-400 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Why this goal failed</span>
                </div>

                {inferenceResult.negativeProof.candidateRules.map((cRule) => (
                  <div
                    key={cRule.ruleId}
                    className="pt-2.5 border-t border-red-500/15 space-y-2"
                  >
                    <div className="font-mono text-[11px] font-semibold text-primary flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-violet-500/12 text-violet-600 dark:text-violet-300">
                        {cRule.ruleId}
                      </span>
                      <span className="font-sans text-secondary font-medium">
                        conditions
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      {cRule.satisfiedPremises.map((p) => (
                        <div
                          key={p}
                          className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400"
                        >
                          <span className="font-semibold">✓</span>
                          <span>{getFactLabel(p)}</span>
                        </div>
                      ))}
                      {cRule.unsatisfiedPremises.map((p) => (
                        <div key={p} className="flex items-center gap-2 text-red-600 dark:text-red-400">
                          <span className="font-semibold">✕</span>
                          <span>{getFactLabel(p)}</span>
                          <span className="text-muted text-[11px]">(missing)</span>
                        </div>
                      ))}
                    </div>

                    {cRule.blockedByExclusion && (
                      <div className="text-[11px] text-amber-600 dark:text-amber-400 pt-1 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Blocked because{' '}
                          <strong>
                            {getFactLabel(cRule.blockedByExclusion.excludedByFactId)}
                          </strong>{' '}
                          is active
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Step-by-Step Timeline */}
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="section-header">Reasoning Steps</span>
                <span className="text-[11px] text-muted">Click a step to inspect</span>
              </div>

              {/* Group 1: Phase 1 Forward Immediate */}
              {groupedSteps.phase1.length > 0 && (
                <div className="space-y-3">
                  <div className="text-xs font-medium text-sky-600 dark:text-sky-400 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                    <span>Phase 1 · Forward Sweep</span>
                  </div>

                  <div className="border-l border-hairline ml-1 pl-4 space-y-2">
                    {groupedSteps.phase1.map((step) => (
                      <StepTimelineItem
                        key={step.stepNumber}
                        step={step}
                        index={step.stepNumber - 1}
                        isSelected={currentStepIndex === step.stepNumber - 1}
                        onSelectStep={onSelectStep}
                        facts={facts}
                        strategy={strategy}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Group 2: Phase 2 Goal-Directed Backward */}
              {groupedSteps.phase2.length > 0 && (
                <div className="space-y-3 pt-1">
                  <div className="text-xs font-medium text-violet-600 dark:text-violet-400 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
                    <span>
                      {strategy === 'mixed'
                        ? 'Phase 2 · Backward Goal Check'
                        : 'Backward Goal Check'}
                    </span>
                  </div>

                  <div className="border-l border-hairline ml-1 pl-4 space-y-2">
                    {groupedSteps.phase2.map((step) => (
                      <StepTimelineItem
                        key={step.stepNumber}
                        step={step}
                        index={step.stepNumber - 1}
                        isSelected={currentStepIndex === step.stepNumber - 1}
                        onSelectStep={onSelectStep}
                        facts={facts}
                        strategy={strategy}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Group 3: Pure Forward Saturation */}
              {groupedSteps.saturation.length > 0 && (
                <div className="space-y-3 pt-1">
                  <div className="text-xs font-medium text-sky-600 dark:text-sky-400 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                    <span>Forward Pass</span>
                  </div>

                  <div className="border-l border-hairline ml-1 pl-4 space-y-2">
                    {groupedSteps.saturation.map((step) => (
                      <StepTimelineItem
                        key={step.stepNumber}
                        step={step}
                        index={step.stepNumber - 1}
                        isSelected={currentStepIndex === step.stepNumber - 1}
                        onSelectStep={onSelectStep}
                        facts={facts}
                        strategy={strategy}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: STRATEGY BENCHMARK                                 */}
        {/* ========================================================= */}
        {activeTab === 'benchmark' && (() => {
          const m = comparison.mixed.metrics;
          const f = comparison.forward.metrics;
          const b = comparison.backward.metrics;

          const minRuleChecks = Math.min(m.rulesEvaluated, f.rulesEvaluated, b.rulesEvaluated);
          const minOffGoal = Math.min(m.offGoalDeductions, f.offGoalDeductions, b.offGoalDeductions);
          const minSteps = Math.min(m.totalSteps, f.totalSteps, b.totalSteps);

          const provenDepths = [
            comparison.mixed.success ? m.maxSubGoalDepth : Infinity,
            comparison.forward.success ? f.maxSubGoalDepth : Infinity,
            comparison.backward.success ? b.maxSubGoalDepth : Infinity,
          ];
          const minProvenDepth = Math.min(...provenDepths);

          const cellClass = (isBest: boolean) =>
            isBest
              ? 'py-3 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums'
              : 'py-3 text-center text-xs text-primary tabular-nums';

          const synthesisText = buildBenchmarkSynthesis(
            comparison,
            getFactLabel(targetGoalId)
          );

          return (
            <div className="space-y-7 text-xs">
              <div className="space-y-1.5">
                <div className="section-header">Strategy Comparison</div>
                <p className="text-xs text-muted leading-relaxed">
                  How Mixed, Forward, and Backward chaining perform on the current scenario.
                </p>
              </div>

              {/* Clean Borderless Metric Table */}
              <div className="divide-y divide-hairline-subtle">
                <div className="grid grid-cols-4 pb-2.5 text-[11px] text-muted font-medium">
                  <div>Metric</div>
                  <div className="text-center">Mixed</div>
                  <div className="text-center">Forward</div>
                  <div className="text-center">Backward</div>
                </div>

                <div className="grid grid-cols-4 items-center">
                  <div className="py-3 text-xs text-secondary">Rule Checks</div>
                  <div className={cellClass(m.rulesEvaluated === minRuleChecks)}>
                    {m.rulesEvaluated}
                  </div>
                  <div className={cellClass(f.rulesEvaluated === minRuleChecks)}>
                    {f.rulesEvaluated}
                  </div>
                  <div className={cellClass(b.rulesEvaluated === minRuleChecks)}>
                    {b.rulesEvaluated}
                  </div>
                </div>

                <div className="grid grid-cols-4 items-center">
                  <div className="py-3 text-xs text-secondary">Rules Fired</div>
                  <div className="py-3 text-center text-xs text-primary tabular-nums">
                    {m.rulesFired}
                  </div>
                  <div className="py-3 text-center text-xs text-primary tabular-nums">
                    {f.rulesFired}
                  </div>
                  <div className="py-3 text-center text-xs text-primary tabular-nums">
                    {b.rulesFired}
                  </div>
                </div>

                <div className="grid grid-cols-4 items-center">
                  <div className="py-3 text-xs text-secondary">Tree Depth</div>
                  <div
                    className={cellClass(
                      comparison.mixed.success && m.maxSubGoalDepth === minProvenDepth
                    )}
                  >
                    {comparison.mixed.success ? m.maxSubGoalDepth : `${m.maxSubGoalDepth} (—)`}
                  </div>
                  <div
                    className={cellClass(
                      comparison.forward.success && f.maxSubGoalDepth === minProvenDepth
                    )}
                  >
                    {comparison.forward.success ? f.maxSubGoalDepth : '—'}
                  </div>
                  <div
                    className={cellClass(
                      comparison.backward.success && b.maxSubGoalDepth === minProvenDepth
                    )}
                  >
                    {comparison.backward.success ? b.maxSubGoalDepth : `${b.maxSubGoalDepth} (—)`}
                  </div>
                </div>

                <div className="grid grid-cols-4 items-center">
                  <div className="py-3 text-xs text-secondary">Extra Facts</div>
                  <div className={cellClass(m.offGoalDeductions === minOffGoal)}>
                    {m.offGoalDeductions}
                  </div>
                  <div className={cellClass(f.offGoalDeductions === minOffGoal)}>
                    {f.offGoalDeductions}
                  </div>
                  <div className={cellClass(b.offGoalDeductions === minOffGoal)}>
                    {b.offGoalDeductions}
                  </div>
                </div>

                <div className="grid grid-cols-4 items-center">
                  <div className="py-3 text-xs text-secondary">Trace Steps</div>
                  <div className={cellClass(m.totalSteps === minSteps)}>
                    {m.totalSteps}
                  </div>
                  <div className={cellClass(f.totalSteps === minSteps)}>
                    {f.totalSteps}
                  </div>
                  <div className={cellClass(b.totalSteps === minSteps)}>
                    {b.totalSteps}
                  </div>
                </div>
              </div>

              {/* Open Editorial Synthesis */}
              <div className="pt-2 space-y-2">
                <div className="text-xs font-semibold text-primary">
                  Strategy Analysis
                </div>
                <p className="text-xs text-secondary leading-relaxed">
                  {synthesisText}
                </p>
              </div>
            </div>
          );
        })()}

        {/* ========================================================= */}
        {/* TAB 3: EPISTEMIC & OPERATIONAL BOUNDARIES                 */}
        {/* ========================================================= */}
        {activeTab === 'epistemic' && (
          <div className="space-y-7 text-xs">
            <div className="space-y-3">
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>What the Logic Guarantees</span>
              </div>
              <div className="space-y-2.5 border-l-2 border-emerald-500/35 pl-4">
                {epistemic.guarantees.map((guarantee, idx) => (
                  <p key={idx} className="text-xs text-secondary leading-relaxed">
                    {guarantee}
                  </p>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Real-World Blind Spots</span>
              </div>

              <div className="space-y-5">
                {epistemic.boundaries.map((boundary) => (
                  <div key={boundary.id} className="space-y-1.5">
                    <div className="font-semibold text-primary text-[13px]">
                      {boundary.title}
                    </div>
                    <p className="text-xs text-secondary leading-relaxed">
                      {boundary.practicalBlindSpot}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {epistemic.sensorAlerts.length > 0 && (
              <div className="space-y-3 pt-2">
                <div className="section-header">Active Sensor Epistemic Alerts</div>
                <div className="space-y-2.5">
                  {epistemic.sensorAlerts.map((alert) => (
                    <div
                      key={alert.factId}
                      className="p-3.5 rounded-2xl bg-surface/75 space-y-1.5"
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                        <span>{getFactLabel(alert.factId)}</span>
                      </div>
                      <p className="text-xs text-secondary leading-relaxed">
                        {alert.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

// ============================================================================
// Single Timeline Step Item Component
// ============================================================================

interface StepTimelineItemProps {
  step: ReasoningStep;
  index: number;
  isSelected: boolean;
  onSelectStep: (stepIndex: number) => void;
  facts: FactDefinition[];
  strategy: InferenceStrategy;
}

const StepTimelineItem: React.FC<StepTimelineItemProps> = ({
  step,
  index,
  isSelected,
  onSelectStep,
  facts,
  strategy,
}) => {
  let markerBg = 'bg-zinc-500';
  if (isSelected) {
    markerBg = 'bg-amber-500 ring-4 ring-amber-500/20';
  } else if (step.action === 'subgoal_failed') {
    markerBg = 'bg-red-500';
  } else if (step.action === 'subgoal_proven') {
    markerBg = 'bg-emerald-500';
  } else if (
    step.phase === 'forward_immediate' ||
    step.phase === 'forward_saturation'
  ) {
    markerBg = 'bg-sky-500';
  } else if (step.phase === 'backward_goal') {
    markerBg = 'bg-violet-500';
  }

  const actionLabel = ACTION_LABELS[step.action] ?? step.action;
  const actionColor =
    step.action === 'subgoal_proven'
      ? 'text-emerald-600 dark:text-emerald-400'
      : step.action === 'subgoal_failed'
      ? 'text-red-600 dark:text-red-400'
      : step.action === 'rule_fired'
      ? 'text-violet-600 dark:text-violet-300'
      : 'text-primary';

  return (
    <div
      onClick={() => onSelectStep(index)}
      className={`relative cursor-pointer rounded-xl transition-colors ${
        isSelected
          ? 'bg-surface p-3.5'
          : 'p-2.5 hover:bg-surface/50'
      }`}
    >
      {/* Circular Node Marker along the vertical left line */}
      <span
        className={`absolute top-4 rounded-full transition-all ${markerBg} ${
          isSelected ? '-left-[21px] w-2.5 h-2.5' : '-left-[20px] w-2 h-2'
        }`}
      />

      {/* Top Header: Step number, Action & Rule ID */}
      <div className="flex items-center justify-between text-[11px] mb-1.5">
        <div className="flex items-center gap-2">
          <span className="font-mono font-semibold text-muted tabular-nums">
            #{step.stepNumber}
          </span>
          <span className={`font-semibold ${actionColor}`}>{actionLabel}</span>
        </div>
        {step.ruleId && (
          <span className="px-2 py-0.5 rounded-full bg-violet-500/12 font-mono text-[10px] text-violet-600 dark:text-violet-300 font-semibold">
            {step.ruleId}
          </span>
        )}
      </div>

      {/* Explanation Text */}
      <p className="font-sans text-xs text-secondary leading-relaxed">
        {step.explanation}
      </p>

      {/* Inline Working Memory Snapshot when this step is active */}
      {isSelected && (
        <div className="mt-3 pt-3 border-t border-hairline-subtle space-y-2">
          <div className="text-muted text-[11px] font-medium">
            Known facts at this step ({step.workingFactsSnapshot.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {step.workingFactsSnapshot.map((factId) => {
              const label =
                facts.find((f) => f.id === factId)?.label ?? factId;
              const isMixed = strategy === 'mixed';
              const isForwardDeduced = step.forwardDeducedSnapshot.includes(factId);
              const isBackwardProven = step.backwardProvenSnapshot.includes(factId);

              let pillColor = 'bg-sky-500/10 text-sky-700 dark:text-sky-300';
              let phaseSuffix = '';
              if (isMixed && isForwardDeduced) {
                pillColor =
                  'bg-sky-500/16 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/25';
                phaseSuffix = ' · P1';
              } else if (isMixed && isBackwardProven) {
                pillColor = 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
                phaseSuffix = ' · P2';
              } else if (isForwardDeduced || isBackwardProven) {
                pillColor = 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
              }

              return (
                <span
                  key={factId}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${pillColor}`}
                >
                  {label}
                  {phaseSuffix}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
