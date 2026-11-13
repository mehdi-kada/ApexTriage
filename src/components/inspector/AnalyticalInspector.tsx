'use client';

import React, { useState, useMemo } from 'react';
import {
  Language,
  InferenceStrategy,
  FactDefinition,
  RuleDefinition,
  InferenceResult,
  StrategyComparison,
  EpistemicAnalysis,
  ReasoningStep,
} from '@/lib/engine/types';
import { DICTIONARY } from '@/lib/i18n';
import {
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';

export interface AnalyticalInspectorProps {
  language: Language;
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
  language,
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
  const t = DICTIONARY[language].inspector;

  const getFactLabel = (factId: string) =>
    facts.find((f) => f.id === factId)?.label[language] ?? factId;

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
    <aside className="h-full flex flex-col min-h-0 bg-canvas text-primary border-l border-hairline select-none overflow-hidden">
      {/* ----------------------------------------------------------- */}
      {/* 1. Single Clean Tab Bar                                     */}
      {/* ----------------------------------------------------------- */}
      <div className="h-10 shrink-0 border-b border-hairline bg-canvas flex items-center px-3 gap-1 text-xs">
        {(
          [
            { id: 'trace', label: 'Steps & Proof' },
            { id: 'benchmark', label: 'Compare' },
            { id: 'epistemic', label: 'Limits' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`h-full px-3 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-emerald-500 text-primary font-semibold'
                : 'border-transparent text-muted hover:text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ----------------------------------------------------------- */}
      {/* 2. Scrollable Body Content per Tab                          */}
      {/* ----------------------------------------------------------- */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-5">
        {/* ========================================================= */}
        {/* TAB 1: EXECUTION TRACE & NEGATIVE PROOF                   */}
        {/* ========================================================= */}
        {activeTab === 'trace' && (
          <div className="space-y-5">
            {/* Target Goal Verdict Summary */}
            <div className="p-3 border border-hairline bg-surface space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-primary truncate">
                  {getFactLabel(targetGoalId)}
                </span>
                <span
                  className={`font-mono text-[10px] font-semibold uppercase flex items-center gap-1.5 shrink-0 ${
                    inferenceResult.success ? 'text-emerald-500' : 'text-red-500'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 inline-block ${
                      inferenceResult.success ? 'bg-emerald-500' : 'bg-red-500'
                    }`}
                  />
                  <span>{inferenceResult.success ? 'Proven' : 'Unproven'}</span>
                </span>
              </div>
              <p className="text-xs text-secondary leading-snug">
                {inferenceResult.success ? t.verdictEstablished : t.verdictFailed}
              </p>
            </div>

            {/* Negative Proof Diagnosis (If unproven) */}
            {!inferenceResult.success && inferenceResult.negativeProof && (
              <div className="p-3 border-l-2 border-red-500 bg-surface/60 space-y-3 text-xs">
                <div className="flex items-center gap-1.5 text-red-500 font-semibold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Why this goal failed</span>
                </div>

                {inferenceResult.negativeProof.candidateRules.map((cRule) => (
                  <div
                    key={cRule.ruleId}
                    className="pt-2 border-t border-hairline space-y-1.5"
                  >
                    <div className="font-mono text-[11px] font-semibold text-primary">
                      Rule {cRule.ruleId} conditions:
                    </div>

                    <div className="space-y-1 text-xs">
                      {cRule.satisfiedPremises.map((p) => (
                        <div key={p} className="flex items-center gap-1.5 text-emerald-500">
                          <span className="font-mono font-bold">✓</span>
                          <span>{getFactLabel(p)}</span>
                        </div>
                      ))}
                      {cRule.unsatisfiedPremises.map((p) => (
                        <div key={p} className="flex items-center gap-1.5 text-red-500">
                          <span className="font-mono font-bold">✕</span>
                          <span>{getFactLabel(p)}</span>
                          <span className="text-muted text-[11px]">(missing)</span>
                        </div>
                      ))}
                    </div>

                    {cRule.blockedByExclusion && (
                      <div className="text-[11px] text-amber-500 pt-1 flex items-center gap-1.5">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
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
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="section-header">Reasoning Steps</span>
                <span className="text-[11px] text-muted">Click a step to inspect</span>
              </div>

              {/* Group 1: Phase 1 Forward Immediate */}
              {groupedSteps.phase1.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-mono font-semibold text-sky-500 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-sky-500 shrink-0" />
                    <span>Phase 1 · Forward Sweep</span>
                  </div>

                  <div className="border-l border-hairline ml-2 pl-3 space-y-2">
                    {groupedSteps.phase1.map((step) => (
                      <StepTimelineItem
                        key={step.stepNumber}
                        step={step}
                        index={step.stepNumber - 1}
                        isSelected={currentStepIndex === step.stepNumber - 1}
                        onSelectStep={onSelectStep}
                        facts={facts}
                        language={language}
                        strategy={strategy}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Group 2: Phase 2 Goal-Directed Backward */}
              {groupedSteps.phase2.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-mono font-semibold text-emerald-500 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-emerald-500 shrink-0" />
                    <span>
                      {strategy === 'mixed'
                        ? 'Phase 2 · Backward Goal Check'
                        : 'Backward Goal Check'}
                    </span>
                  </div>

                  <div className="border-l border-hairline ml-2 pl-3 space-y-2">
                    {groupedSteps.phase2.map((step) => (
                      <StepTimelineItem
                        key={step.stepNumber}
                        step={step}
                        index={step.stepNumber - 1}
                        isSelected={currentStepIndex === step.stepNumber - 1}
                        onSelectStep={onSelectStep}
                        facts={facts}
                        language={language}
                        strategy={strategy}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Group 3: Pure Forward Saturation */}
              {groupedSteps.saturation.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-mono font-semibold text-secondary flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-zinc-500 shrink-0" />
                    <span>Forward Pass</span>
                  </div>

                  <div className="border-l border-hairline ml-2 pl-3 space-y-2">
                    {groupedSteps.saturation.map((step) => (
                      <StepTimelineItem
                        key={step.stepNumber}
                        step={step}
                        index={step.stepNumber - 1}
                        isSelected={currentStepIndex === step.stepNumber - 1}
                        onSelectStep={onSelectStep}
                        facts={facts}
                        language={language}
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
              ? 'p-2.5 text-center text-xs font-bold text-emerald-500 tabular-nums'
              : 'p-2.5 text-center text-xs text-primary tabular-nums';

          const synthesisText = buildBenchmarkSynthesis(
            comparison,
            getFactLabel(targetGoalId)
          );

          return (
            <div className="space-y-5 text-xs">
              <div>
                <div className="section-header">Strategy Comparison</div>
                <p className="text-xs text-muted mt-1 leading-relaxed">
                  How Mixed, Forward, and Backward chaining perform on the current scenario.
                </p>
              </div>

              <div className="border border-hairline divide-y divide-hairline font-mono">
                <div className="grid grid-cols-4 bg-surface divide-x divide-hairline text-[10px] text-muted font-bold uppercase">
                  <div className="p-2.5">Metric</div>
                  <div className="p-2.5 text-center">Mixed</div>
                  <div className="p-2.5 text-center">Forward</div>
                  <div className="p-2.5 text-center">Backward</div>
                </div>

                <div className="grid grid-cols-4 divide-x divide-hairline items-center">
                  <div className="p-2.5 text-xs text-secondary font-sans">Rule Checks</div>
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

                <div className="grid grid-cols-4 divide-x divide-hairline items-center">
                  <div className="p-2.5 text-xs text-secondary font-sans">Rules Fired</div>
                  <div className="p-2.5 text-center text-xs text-primary tabular-nums">
                    {m.rulesFired}
                  </div>
                  <div className="p-2.5 text-center text-xs text-primary tabular-nums">
                    {f.rulesFired}
                  </div>
                  <div className="p-2.5 text-center text-xs text-primary tabular-nums">
                    {b.rulesFired}
                  </div>
                </div>

                <div className="grid grid-cols-4 divide-x divide-hairline items-center">
                  <div className="p-2.5 text-xs text-secondary font-sans">Tree Depth</div>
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

                <div className="grid grid-cols-4 divide-x divide-hairline items-center">
                  <div className="p-2.5 text-xs text-secondary font-sans">Extra Facts</div>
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

                <div className="grid grid-cols-4 divide-x divide-hairline items-center">
                  <div className="p-2.5 text-xs text-secondary font-sans">Trace Steps</div>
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

              <div className="p-3 bg-surface border border-hairline space-y-1.5">
                <div className="text-xs font-semibold text-primary">
                  {t.benchmarkSynthesisTitle}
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
          <div className="space-y-5 text-xs">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-emerald-500 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>What the Logic Guarantees</span>
              </div>
              <div className="space-y-2 border-l-2 border-emerald-500/40 pl-3">
                {epistemic.guarantees.map((guarantee, idx) => (
                  <p key={idx} className="text-xs text-secondary leading-relaxed">
                    {guarantee[language]}
                  </p>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-hairline">
              <div className="text-xs font-semibold text-amber-500 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Real-World Blind Spots</span>
              </div>

              <div className="divide-y divide-hairline border-t border-b border-hairline">
                {epistemic.boundaries.map((boundary) => (
                  <div key={boundary.id} className="py-3 space-y-1.5">
                    <div className="font-semibold text-primary">
                      {boundary.title[language]}
                    </div>
                    <p className="text-xs text-secondary leading-relaxed">
                      {boundary.practicalBlindSpot[language]}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {epistemic.sensorAlerts.length > 0 && (
              <div className="space-y-2.5 pt-3 border-t border-hairline">
                <div className="section-header">{t.sensorAlertsTitle}</div>
                <div className="space-y-2">
                  {epistemic.sensorAlerts.map((alert) => (
                    <div
                      key={alert.factId}
                      className="p-2.5 border border-hairline bg-surface space-y-1"
                    >
                      <div className="font-mono text-[10px] font-semibold text-amber-500">
                        {getFactLabel(alert.factId)}
                      </div>
                      <p className="text-xs text-secondary leading-relaxed">
                        {alert.note[language]}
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
  language: Language;
  strategy: InferenceStrategy;
}

const StepTimelineItem: React.FC<StepTimelineItemProps> = ({
  step,
  index,
  isSelected,
  onSelectStep,
  facts,
  language,
  strategy,
}) => {
  let markerBg = 'bg-zinc-500';
  if (isSelected) {
    markerBg = 'bg-amber-500';
  } else if (step.action === 'subgoal_failed') {
    markerBg = 'bg-red-500';
  } else if (step.phase === 'forward_immediate') {
    markerBg = 'bg-sky-500';
  } else if (step.phase === 'backward_goal') {
    markerBg = 'bg-emerald-500';
  }

  const actionLabel = ACTION_LABELS[step.action] ?? step.action;

  return (
    <div
      onClick={() => onSelectStep(index)}
      className={`relative cursor-pointer p-2 transition-colors ${
        isSelected
          ? 'bg-surface border border-amber-500/50'
          : 'hover:bg-surface/60 border border-transparent'
      }`}
    >
      {/* Node Marker along the vertical left line */}
      <span
        className={`absolute top-3.5 ${markerBg} ${
          isSelected ? '-left-[17px] w-2.5 h-2.5' : '-left-[16px] w-2 h-2'
        }`}
      />

      {/* Top Header: Step number, Action & Rule ID */}
      <div className="flex items-center justify-between font-mono text-[10px] mb-1">
        <div className="flex items-center gap-1.5">
          <span className="font-bold text-muted tabular-nums">
            #{step.stepNumber}
          </span>
          <span className="text-primary font-semibold">{actionLabel}</span>
        </div>
        {step.ruleId && (
          <span className="px-1.5 py-0.5 border border-hairline bg-canvas text-secondary font-bold">
            {step.ruleId}
          </span>
        )}
      </div>

      {/* Explanation Text */}
      <p className="font-sans text-xs text-secondary leading-snug">
        {step.explanation[language]}
      </p>

      {/* Inline Working Memory Snapshot when this step is active */}
      {isSelected && (
        <div className="mt-2.5 pt-2 border-t border-hairline space-y-1.5">
          <div className="text-muted font-mono text-[10px] flex items-center justify-between">
            <span>Known facts at this step ({step.workingFactsSnapshot.length})</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {step.workingFactsSnapshot.map((factId) => {
              const label =
                facts.find((f) => f.id === factId)?.label[language] ?? factId;
              const isMixed = strategy === 'mixed';
              const isForwardDeduced = step.forwardDeducedSnapshot.includes(factId);
              const isBackwardProven = step.backwardProvenSnapshot.includes(factId);

              let badgeColor = 'border-hairline text-secondary';
              let phaseSuffix = '';
              if (isMixed && isForwardDeduced) {
                badgeColor = 'border-sky-500/60 text-sky-500';
                phaseSuffix = ' · P1';
              } else if (isMixed && isBackwardProven) {
                badgeColor = 'border-emerald-500/60 text-emerald-500';
                phaseSuffix = ' · P2';
              } else if (isForwardDeduced || isBackwardProven) {
                badgeColor = 'border-emerald-500/60 text-emerald-500';
              }

              return (
                <span
                  key={factId}
                  className={`px-1.5 py-0.5 border bg-canvas text-[10px] ${badgeColor}`}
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
