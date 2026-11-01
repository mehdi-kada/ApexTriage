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
import { DICTIONARY, formatTemplate } from '@/lib/i18n';
import {
  Activity,
  ShieldCheck,
  AlertCircle,
  Clock,
  Layers,
  Flame,
  HelpCircle,
  ChevronRight,
  TrendingDown,
  Info,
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

export const AnalyticalInspector: React.FC<AnalyticalInspectorProps> = ({
  language,
  strategy,
  targetGoalId,
  facts,
  rules,
  currentStepIndex,
  onSelectStep,
  inferenceResult,
  comparison,
  epistemic,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('trace');
  const t = DICTIONARY[language].inspector;

  const targetGoalFact = useMemo(() => {
    return facts.find((f) => f.id === targetGoalId);
  }, [facts, targetGoalId]);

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

  const activeStep = inferenceResult.steps[currentStepIndex];

  return (
    <aside className="h-full flex flex-col min-h-0 bg-canvas text-primary border-l border-hairline select-none overflow-hidden">
      {/* ----------------------------------------------------------- */}
      {/* 1. Header Bar with Underline Tabs                           */}
      {/* ----------------------------------------------------------- */}
      <div className="shrink-0 border-b border-hairline bg-canvas">
        {/* Top Title Bar */}
        <div className="h-9 px-4 flex items-center justify-between border-b border-hairline/60">
          <span className="section-header flex items-center space-x-1.5">
            <Activity className="w-3.5 h-3.5 text-zinc-400" />
            <span>03 · Analytical Inspector</span>
          </span>
          <span className="font-mono text-[10px] text-muted uppercase">
            {strategy}
          </span>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center px-2 font-mono text-[11px] overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('trace')}
            className={`py-2 px-3 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'trace'
                ? 'border-emerald-500 text-primary font-semibold'
                : 'border-transparent text-muted hover:text-primary'
            }`}
          >
            {t.tabTrace}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('benchmark')}
            className={`py-2 px-3 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'benchmark'
                ? 'border-emerald-500 text-primary font-semibold'
                : 'border-transparent text-muted hover:text-primary'
            }`}
          >
            {t.tabBenchmark}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('epistemic')}
            className={`py-2 px-3 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'epistemic'
                ? 'border-emerald-500 text-primary font-semibold'
                : 'border-transparent text-muted hover:text-primary'
            }`}
          >
            {t.tabEpistemic}
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* 2. Scrollable Body Content per Tab                          */}
      {/* ----------------------------------------------------------- */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-6">
        {/* ========================================================= */}
        {/* TAB 1: EXECUTION TRACE & NEGATIVE PROOF                   */}
        {/* ========================================================= */}
        {activeTab === 'trace' && (
          <div className="space-y-6">
            {/* Target Goal Summary & Verdict Strip */}
            <div className="pb-4 border-b border-hairline space-y-2 font-mono text-xs">
              <div className="text-muted text-[10px] uppercase tracking-wider">
                Target Diagnostic Goal
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-primary truncate max-w-[190px]">
                  {targetGoalFact?.label[language] ?? targetGoalId}
                </span>
                <span
                  className={`text-[10px] font-semibold uppercase flex items-center space-x-1.5 ${
                    inferenceResult.success ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-none inline-block shrink-0 ${
                      inferenceResult.success ? 'bg-emerald-500' : 'bg-red-500'
                    }`}
                  />
                  <span>
                    {inferenceResult.success ? 'PROVEN' : 'UNPROVEN'}
                  </span>
                </span>
              </div>
              <div className="text-[10px] text-zinc-500">ID : {targetGoalId}</div>

              {/* Verdict Explanation Note */}
              <div className="text-[11px] font-sans text-secondary pt-1">
                {inferenceResult.success ? t.verdictEstablished : t.verdictFailed}
              </div>
            </div>

            {/* Negative Proof Diagnosis (If unproven) */}
            {!inferenceResult.success && inferenceResult.negativeProof && (
              <div className="pl-3 border-l-2 border-red-500 space-y-3 font-mono text-xs">
                <div className="flex items-center space-x-1.5 text-red-400 font-bold uppercase tracking-wider text-[10px]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.negativeProofTitle}</span>
                </div>
                <p className="text-[11px] font-sans text-secondary leading-snug">
                  {inferenceResult.negativeProof.summary[language]}
                </p>

                {/* Candidate Rules Failure Checklist */}
                <div className="space-y-2 pt-2 border-t border-hairline">
                  <div className="text-[10px] text-muted uppercase">
                    Evaluated Candidate Rules:
                  </div>
                  {inferenceResult.negativeProof.candidateRules.map((cRule) => (
                    <div
                      key={cRule.ruleId}
                      className="py-2 border-t border-hairline/60 space-y-1.5 text-[11px]"
                    >
                      <div className="font-bold text-primary flex items-center justify-between">
                        <span>{t.ruleWord} {cRule.ruleId}</span>
                        <span className="text-[10px] text-red-400 font-mono font-normal">
                          {cRule.premises.join(' ∧ ')} → {cRule.conclusion}
                        </span>
                      </div>

                      {/* Premise Checklist */}
                      <div className="space-y-1 text-[10px]">
                        {cRule.satisfiedPremises.map((p) => (
                          <div key={p} className="flex items-center space-x-1.5 text-emerald-400">
                            <span className="font-bold">✓</span>
                            <span>{facts.find((f) => f.id === p)?.label[language] ?? p}</span>
                          </div>
                        ))}
                        {cRule.unsatisfiedPremises.map((p) => (
                          <div key={p} className="flex items-center space-x-1.5 text-red-400">
                            <span className="font-bold">✕</span>
                            <span>{facts.find((f) => f.id === p)?.label[language] ?? p}</span>
                            <span className="text-zinc-500 text-[9px]">
                              (missing)
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Mutual Exclusion blocker note */}
                      {cRule.blockedByExclusion && (
                        <div className="text-[10px] text-amber-400 pt-1 border-t border-hairline flex items-center space-x-1">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>
                            {t.negativeProofBlockedBy.replace(
                              '{fact}',
                              cRule.blockedByExclusion.excludedByFactId
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Continuous Vertical Timeline Steps */}
            <div className="space-y-4">
              <div className="section-header">{t.traceTitle}</div>

              {/* Group 1: Phase 1 Forward Immediate */}
              {groupedSteps.phase1.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[10px] font-mono font-bold text-sky-400 uppercase tracking-wider flex items-center space-x-1.5">
                    <span className="w-1.5 h-1.5 bg-sky-500 rounded-none shrink-0" />
                    <span>{t.phase1Header}</span>
                  </div>

                  <div className="border-l border-hairline ml-2 pl-3 space-y-3">
                    {groupedSteps.phase1.map((step) => (
                      <StepTimelineItem
                        key={step.stepNumber}
                        step={step}
                        index={step.stepNumber - 1}
                        isSelected={currentStepIndex === step.stepNumber - 1}
                        onSelectStep={onSelectStep}
                        facts={facts}
                        language={language}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Group 2: Phase 2 Goal-Directed Backward */}
              {groupedSteps.phase2.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-wider flex items-center space-x-1.5">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-none shrink-0" />
                    <span>{t.phase2Header}</span>
                  </div>

                  <div className="border-l border-hairline ml-2 pl-3 space-y-3">
                    {groupedSteps.phase2.map((step) => (
                      <StepTimelineItem
                        key={step.stepNumber}
                        step={step}
                        index={step.stepNumber - 1}
                        isSelected={currentStepIndex === step.stepNumber - 1}
                        onSelectStep={onSelectStep}
                        facts={facts}
                        language={language}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Group 3: Pure Forward Saturation */}
              {groupedSteps.saturation.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider flex items-center space-x-1.5">
                    <span className="w-1.5 h-1.5 bg-zinc-500 rounded-none shrink-0" />
                    <span>{t.phaseSaturationHeader}</span>
                  </div>

                  <div className="border-l border-hairline ml-2 pl-3 space-y-3">
                    {groupedSteps.saturation.map((step) => (
                      <StepTimelineItem
                        key={step.stepNumber}
                        step={step}
                        index={step.stepNumber - 1}
                        isSelected={currentStepIndex === step.stepNumber - 1}
                        onSelectStep={onSelectStep}
                        facts={facts}
                        language={language}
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
        {activeTab === 'benchmark' && (
          <div className="space-y-6 font-mono text-xs">
            <div>
              <div className="section-header">{t.benchmarkTitle}</div>
              <p className="text-[11px] font-sans text-muted mt-1 leading-relaxed">
                {t.benchmarkSubtitle}
              </p>
            </div>

            {/* Swiss Typographic Comparison Grid */}
            <div className="border border-hairline divide-y divide-hairline">
              {/* Header Row */}
              <div className="grid grid-cols-4 bg-zinc-950/60 divide-x divide-hairline text-[10px] text-muted font-bold uppercase tracking-wider">
                <div className="p-2.5 col-span-1">{t.metricLabel}</div>
                <div className="p-2.5 text-center text-emerald-400 bg-emerald-950/20">
                  Mixed
                </div>
                <div className="p-2.5 text-center">Forward</div>
                <div className="p-2.5 text-center">Backward</div>
              </div>

              {/* Metric 1: Total Steps */}
              <div className="grid grid-cols-4 divide-x divide-hairline items-center">
                <div className="p-2.5 text-[11px] text-secondary font-sans">
                  {t.metricTotalSteps}
                </div>
                <div className="p-2.5 text-center text-base font-bold text-emerald-400 bg-emerald-950/10 tabular-nums">
                  {comparison.mixed.metrics.totalSteps}
                </div>
                <div className="p-2.5 text-center text-sm font-semibold text-primary tabular-nums">
                  {comparison.forward.metrics.totalSteps}
                </div>
                <div className="p-2.5 text-center text-sm font-semibold text-primary tabular-nums">
                  {comparison.backward.metrics.totalSteps}
                </div>
              </div>

              {/* Metric 2: Rules Evaluated & Fired */}
              <div className="grid grid-cols-4 divide-x divide-hairline items-center">
                <div className="p-2.5 text-[11px] text-secondary font-sans">
                  {t.metricRulesEvaluated}
                </div>
                <div className="p-2.5 text-center text-sm font-bold text-emerald-400 bg-emerald-950/10 tabular-nums">
                  {comparison.mixed.metrics.rulesFired} / {comparison.mixed.metrics.rulesEvaluated}
                </div>
                <div className="p-2.5 text-center text-xs text-primary tabular-nums">
                  {comparison.forward.metrics.rulesFired} / {comparison.forward.metrics.rulesEvaluated}
                </div>
                <div className="p-2.5 text-center text-xs text-primary tabular-nums">
                  {comparison.backward.metrics.rulesFired} / {comparison.backward.metrics.rulesEvaluated}
                </div>
              </div>

              {/* Metric 3: Max Sub-Goal Tree Depth */}
              <div className="grid grid-cols-4 divide-x divide-hairline items-center">
                <div className="p-2.5 text-[11px] text-secondary font-sans">
                  {t.metricMaxDepth}
                </div>
                <div className="p-2.5 text-center text-base font-bold text-emerald-400 bg-emerald-950/10 tabular-nums">
                  {comparison.mixed.metrics.maxSubGoalDepth}
                </div>
                <div className="p-2.5 text-center text-sm text-primary tabular-nums">
                  {comparison.forward.metrics.maxSubGoalDepth}
                </div>
                <div className="p-2.5 text-center text-sm text-primary tabular-nums">
                  {comparison.backward.metrics.maxSubGoalDepth}
                </div>
              </div>

              {/* Metric 4: Off-Goal Deductions */}
              <div className="grid grid-cols-4 divide-x divide-hairline items-center">
                <div className="p-2.5 text-[11px] text-secondary font-sans">
                  {t.metricOffGoalDeductions}
                </div>
                <div className="p-2.5 text-center text-sm font-bold text-emerald-400 bg-emerald-950/10 tabular-nums">
                  {comparison.mixed.metrics.offGoalDeductions}
                </div>
                <div className="p-2.5 text-center text-xs text-primary tabular-nums">
                  {comparison.forward.metrics.offGoalDeductions}
                </div>
                <div className="p-2.5 text-center text-xs text-primary tabular-nums">
                  {comparison.backward.metrics.offGoalDeductions}
                </div>
              </div>

              {/* Metric 5: Execution Time */}
              <div className="grid grid-cols-4 divide-x divide-hairline items-center">
                <div className="p-2.5 text-[11px] text-secondary font-sans">
                  {t.metricExecutionTime}
                </div>
                <div className="p-2.5 text-center text-xs font-semibold text-emerald-400 bg-emerald-950/10 tabular-nums">
                  {comparison.mixed.metrics.executionTimeMs} ms
                </div>
                <div className="p-2.5 text-center text-xs text-muted tabular-nums">
                  {comparison.forward.metrics.executionTimeMs} ms
                </div>
                <div className="p-2.5 text-center text-xs text-muted tabular-nums">
                  {comparison.backward.metrics.executionTimeMs} ms
                </div>
              </div>
            </div>

            {/* Industrial Domain Fit & Synthesis Editorial */}
            <div className="space-y-2 pt-4 border-t border-hairline font-sans">
              <div className="font-mono text-[10px] text-muted uppercase font-bold tracking-wider">
                {t.benchmarkSynthesisTitle}
              </div>
              <p className="text-[11px] text-secondary leading-relaxed font-sans">
                {t.benchmarkSynthesisBody}
              </p>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: EPISTEMIC & OPERATIONAL BOUNDARIES                 */}
        {/* ========================================================= */}
        {activeTab === 'epistemic' && (
          <div className="space-y-6 font-mono text-xs">
            <div>
              <div className="section-header">{t.epistemicTitle}</div>
              <p className="text-[11px] font-sans text-muted mt-1 leading-relaxed">
                {t.epistemicSubtitle}
              </p>
            </div>

            {/* Zone A: Formal Logical Guarantees */}
            <div className="space-y-2">
              <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold flex items-center space-x-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{t.formalGuaranteesTitle}</span>
              </div>
              <div className="space-y-2 border-l border-emerald-500/40 pl-3">
                {epistemic.guarantees.map((guarantee, idx) => (
                  <div key={idx} className="text-[11px] font-sans text-secondary leading-snug">
                    <span className="text-emerald-400 font-bold mr-1.5 font-mono">
                      [G{idx + 1}]
                    </span>
                    {guarantee[language]}
                  </div>
                ))}
              </div>
            </div>

            {/* Zone B: Real-World Maintenance Blind Spots */}
            <div className="space-y-3 pt-3 border-t border-hairline">
              <div className="text-[10px] uppercase tracking-wider text-amber-400 font-bold flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{t.blindSpotsTitle}</span>
              </div>

              <div className="space-y-3">
                {epistemic.boundaries.map((boundary) => {
                  const severityBadge =
                    boundary.severity === 'critical'
                      ? 'border-red-500 text-red-400'
                      : boundary.severity === 'warning'
                      ? 'border-amber-500 text-amber-400'
                      : 'border-zinc-500 text-zinc-400';

                  return (
                    <div
                      key={boundary.id}
                      className="py-3 border-t border-hairline space-y-2 text-[11px]"
                    >
                      <div className="flex items-center justify-between font-mono">
                        <span className="font-bold text-primary truncate">
                          {boundary.title[language]}
                        </span>
                        <span className={`text-[9px] uppercase px-1.5 py-0.2 border ${severityBadge}`}>
                          {boundary.severity}
                        </span>
                      </div>

                      <div className="space-y-1 font-sans text-[11px]">
                        <div className="text-secondary leading-snug">
                          <span className="text-emerald-400 font-semibold font-mono text-[10px] mr-1">
                            {t.logicLabel}
                          </span>
                          {boundary.formalGuarantee[language]}
                        </div>
                        <div className="text-secondary leading-snug">
                          <span className="text-amber-400 font-semibold font-mono text-[10px] mr-1">
                            {t.realityLabel}
                          </span>
                          {boundary.practicalBlindSpot[language]}
                        </div>
                      </div>

                      <div className="text-[9px] font-mono text-zinc-500 truncate">
                        {t.affectedFacts} {boundary.affectedFactIds.join(', ')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Zone C: Dynamic Sensor Alerts */}
            {epistemic.sensorAlerts.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-hairline">
                <div className="text-[10px] uppercase tracking-wider text-muted font-bold flex items-center space-x-1.5">
                  <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <span>{t.sensorAlertsTitle}</span>
                </div>

                <div className="space-y-2">
                  {epistemic.sensorAlerts.map((alert) => (
                    <div
                      key={alert.factId}
                      className="py-2 border-t border-hairline space-y-1 text-[11px]"
                    >
                      <div className="font-mono text-[10px] font-bold text-primary flex items-center space-x-1.5">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-none shrink-0" />
                        <span>{facts.find((f) => f.id === alert.factId)?.label[language] ?? alert.factId}</span>
                      </div>
                      <p className="font-sans text-[10.5px] text-secondary leading-relaxed">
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
}

const StepTimelineItem: React.FC<StepTimelineItemProps> = ({
  step,
  index,
  isSelected,
  onSelectStep,
  facts,
  language,
}) => {
  const t = DICTIONARY[language].inspector;
  let markerBg = 'bg-zinc-600';
  if (isSelected) {
    markerBg = 'bg-amber-500';
  } else if (step.action === 'subgoal_failed') {
    markerBg = 'bg-red-500';
  } else if (step.phase === 'forward_immediate') {
    markerBg = 'bg-sky-500';
  } else if (step.phase === 'backward_goal') {
    markerBg = 'bg-emerald-500';
  }

  return (
    <div
      onClick={() => onSelectStep(index)}
      className={`relative cursor-pointer py-1.5 transition-colors ${
        isSelected ? 'bg-amber-500/5' : 'hover:bg-zinc-900/30'
      }`}
    >
      {/* Node Marker along the vertical left line */}
      <span
        className={`absolute top-3 rounded-none ${markerBg} ${
          isSelected ? '-left-[18px] w-2.5 h-2.5' : '-left-[17px] w-2 h-2'
        }`}
      />

      {/* Top Header: Step number, Action & Rule ID */}
      <div className="flex items-center justify-between font-mono text-[9px] mb-1">
        <div className="flex items-center space-x-1.5">
          <span className="font-bold text-muted tabular-nums">
            {String(step.stepNumber).padStart(2, '0')}
          </span>
          <span className="text-zinc-600">|</span>
          <span className="uppercase text-primary font-semibold">{step.action}</span>
        </div>
        {step.ruleId && (
          <span className="px-1 py-0.2 border border-hairline text-zinc-400 font-bold">
            {step.ruleId}
          </span>
        )}
      </div>

      {/* Explanation Text */}
      <p className="font-sans text-[11px] text-secondary leading-snug">
        {step.explanation[language]}
      </p>

      {/* Inline Working Memory Snapshot when this step is active */}
      {isSelected && (
        <div className="mt-2 pt-2 border-t border-hairline/80 space-y-1.5 font-mono text-[10px]">
          <div className="text-muted text-[9px] uppercase tracking-wider flex items-center justify-between">
            <span>{formatTemplate(t.activeMemory, { count: step.workingFactsSnapshot.length })}</span>
            <span className="text-amber-400 font-bold">{t.activeTag}</span>
          </div>
          <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
            {step.workingFactsSnapshot.map((factId) => {
              const isP1 = step.forwardDeducedSnapshot.includes(factId);
              const isP2 = step.backwardProvenSnapshot.includes(factId);

              let badgeColor = 'border-hairline text-zinc-400';
              if (isP1) badgeColor = 'border-sky-500 text-sky-400';
              if (isP2) badgeColor = 'border-emerald-500 text-emerald-400';

              return (
                <span
                  key={factId}
                  className={`px-1.5 py-0.5 border text-[9px] font-mono truncate max-w-[150px] ${badgeColor}`}
                >
                  {factId}
                  {isP1 ? ' (P1)' : isP2 ? ' (P2)' : ''}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
