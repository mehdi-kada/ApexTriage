'use client';

import React from 'react';
import {
  FactDefinition,
  ScenarioPreset,
  ReasoningStep,
  RuleDefinition,
  InferenceStrategy,
} from '@/lib/engine/types';
import { SCENARIO_PRESETS, getFactById } from '@/lib/engine/knowledge-base';

export interface TelemetrySidebarProps {
  strategy?: InferenceStrategy;
  activePresetId: string | null;
  onSelectPreset: (preset: ScenarioPreset) => void;
  facts: FactDefinition[];
  rules: RuleDefinition[];
  activeFactIds: string[];
  onToggleFact: (factId: string) => void;
  onSetPressureState: (mode: 'normal' | 'low' | 'unknown') => void;
  currentStep?: ReasoningStep;
  initialFactIds: string[];
}

export const TelemetrySidebar: React.FC<TelemetrySidebarProps> = ({
  strategy,
  activePresetId,
  onSelectPreset,
  facts,
  rules,
  activeFactIds,
  onToggleFact,
  onSetPressureState,
  currentStep,
  initialFactIds,
}) => {
  // Determine current active working memory based on current scrubber step
  const currentWorkingMemory = currentStep
    ? currentStep.workingFactsSnapshot
    : activeFactIds;

  const forwardDeducedAtStep = currentStep
    ? currentStep.forwardDeducedSnapshot
    : [];

  // Determine pressure state
  const pressureState: 'normal' | 'low' | 'unknown' = activeFactIds.includes('normal_pressure')
    ? 'normal'
    : activeFactIds.includes('low_pressure')
    ? 'low'
    : 'unknown';

  // Group facts by category
  const observationFacts = facts.filter(
    (f) =>
      f.category === 'observation' &&
      f.id !== 'normal_pressure' &&
      f.id !== 'low_pressure'
  );

  const contextAndResourceFacts = facts.filter(
    (f) => f.category === 'context' || f.category === 'resource'
  );

  // Derived facts currently in working memory (not in initial facts)
  const derivedFactsInWM = currentWorkingMemory.filter(
    (id) => !initialFactIds.includes(id)
  );

  const isMixedMode = strategy
    ? strategy === 'mixed'
    : currentStep?.phase !== 'forward_saturation';

  // Helper to find which rule derived a fact
  const getDeductionSource = (factId: string) => {
    const isPhase1 = isMixedMode && forwardDeducedAtStep.includes(factId);
    const rule = rules.find((r) => r.conclusion === factId);
    const ruleId = rule ? rule.id : 'R?';
    return {
      ruleId,
      tier: rule?.tier ?? 'diagnostic',
      isPhase1,
    };
  };

  const activePreset = SCENARIO_PRESETS.find((p) => p.id === activePresetId);

  const renderFactToggle = (fact: FactDefinition) => {
    const isActive = activeFactIds.includes(fact.id);
    return (
      <button
        key={fact.id}
        type="button"
        role="switch"
        aria-checked={isActive}
        onClick={() => onToggleFact(fact.id)}
        className="w-full py-2 px-2.5 -mx-2.5 rounded-xl flex items-center justify-between gap-3 text-left group hover:bg-surface/60 transition-colors"
        style={{ width: 'calc(100% + 1.25rem)' }}
      >
        <span
          className={`text-[13px] truncate transition-colors ${
            isActive
              ? 'text-primary font-medium'
              : 'text-muted group-hover:text-secondary'
          }`}
        >
          {fact.label}
        </span>

        {/* Modern pill toggle switch (Sky = Active Knowledge / Fact) */}
        <span
          aria-hidden="true"
          className={`w-9 h-5 rounded-full p-0.5 shrink-0 transition-colors flex items-center ${
            isActive
              ? 'bg-sky-500 justify-end'
              : 'bg-surface-hover justify-start'
          }`}
        >
          <span className="w-4 h-4 rounded-full bg-white shadow-sm block transition-transform" />
        </span>
      </button>
    );
  };

  return (
    <aside className="h-full flex flex-col overflow-y-auto select-none bg-canvas px-5 py-5 space-y-5">
      {/* ------------------------------------------------------------- */}
      {/* Zone 1: Scenario Presets                                      */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="section-header">Scenarios</span>
          <span className="text-[11px] text-muted tabular-nums">
            {SCENARIO_PRESETS.length} presets
          </span>
        </div>

        <div className="space-y-1">
          {SCENARIO_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`w-full text-left px-3 py-2 rounded-xl transition-colors flex items-start justify-between gap-2.5 ${
                  isActive
                    ? 'bg-surface text-primary font-medium'
                    : 'text-secondary hover:bg-surface/50 hover:text-primary'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 mt-1.5 transition-colors ${
                      isActive ? 'bg-emerald-500' : 'bg-transparent'
                    }`}
                  />
                  <span className="text-[13px] leading-snug">{preset.name}</span>
                </div>
                <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400 shrink-0">
                  {preset.targetGoalId === 'priority_intervention' ? 'R3' : 'R5'}
                </span>
              </button>
            );
          })}
        </div>

        {activePreset && (
          <p className="text-xs text-muted leading-relaxed px-1 pt-0.5">
            {activePreset.description}
          </p>
        )}
      </section>

      {/* ------------------------------------------------------------- */}
      {/* Zone 2: Input Facts (Clean Toggle Rows)                       */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-4 pt-5 border-t border-hairline-subtle">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
            <span className="section-header">Input Facts</span>
          </div>
          <span className="text-xs text-sky-600 dark:text-sky-400 tabular-nums font-medium">
            {activeFactIds.length} active
          </span>
        </div>

        {/* Pressure 3-Way Switch (Normal / Low / Off) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1 text-xs">
            <span className="text-secondary font-medium">Hydraulic pressure</span>
            <span className="text-[11px] text-muted">mutually exclusive</span>
          </div>

          <div className="grid grid-cols-3 rounded-full bg-surface p-1 gap-1">
            {(
              [
                { id: 'normal', label: 'Normal', dot: 'bg-emerald-500' },
                { id: 'low', label: 'Low', dot: 'bg-red-500' },
                { id: 'unknown', label: 'Off', dot: 'bg-amber-500' },
              ] as const
            ).map((opt) => {
              const selected = pressureState === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetPressureState(opt.id)}
                  className={`py-1.5 px-2 rounded-full text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                    selected
                      ? 'bg-elevated text-primary shadow-sm font-semibold'
                      : 'text-muted hover:text-primary'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full inline-block ${
                      selected ? opt.dot : 'bg-zinc-500/40'
                    }`}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggleable Observation & Context Facts (No enclosing border box) */}
        <div className="space-y-1">
          {observationFacts.map(renderFactToggle)}
          {contextAndResourceFacts.length > 0 && (
            <div className="pt-1.5 mt-1.5 border-t border-hairline-subtle space-y-1">
              {contextAndResourceFacts.map(renderFactToggle)}
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* Zone 3: Derived Facts (Containerless Inline List)             */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-3 pt-5 border-t border-hairline-subtle">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
            <span className="section-header">Derived Facts</span>
          </div>
          <span
            className={`text-xs tabular-nums ${
              derivedFactsInWM.length > 0
                ? 'text-sky-600 dark:text-sky-400 font-medium'
                : 'text-muted'
            }`}
          >
            {derivedFactsInWM.length} deduced
          </span>
        </div>

        {derivedFactsInWM.length === 0 ? (
          <div className="text-xs text-muted px-1 py-1">
            {currentStep && currentStep.stepNumber > 0
              ? 'No new deduction at this step.'
              : 'Waiting for the engine to start...'}
          </div>
        ) : (
          <div className="space-y-2 px-1">
            {derivedFactsInWM.map((factId) => {
              const factDef = getFactById(factId, facts);
              const deduction = getDeductionSource(factId);
              const isP1 = deduction.isPhase1;
              const isGoalFact = factDef?.category === 'goal';

              return (
                <div
                  key={factId}
                  className="flex items-center justify-between py-1 text-[13px] gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isGoalFact ? 'bg-emerald-500' : 'bg-sky-500'
                      }`}
                    />
                    <span className="font-medium text-primary truncate">
                      {factDef?.label ?? factId}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[11px] px-2 py-0.5 rounded-full shrink-0 font-medium ${
                      isP1
                        ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                        : 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                    }`}
                  >
                    via {deduction.ruleId}
                    {isMixedMode ? ` (${isP1 ? 'P1' : 'P2'})` : ''}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------- */}
      {/* Zone 4: Rules Overview (Open Typographic List)                */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-3.5 pt-5 border-t border-hairline-subtle">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-500 shrink-0" />
            <span className="section-header">Rules Overview</span>
          </div>
          <span className="text-[11px] text-violet-600/80 dark:text-violet-400/80 tabular-nums font-medium">
            {rules.length} rules
          </span>
        </div>
        <div className="space-y-4 px-1">
          {rules.map((rule) => {
            const conclusionFact = getFactById(rule.conclusion, facts);
            const isConclusionInWM = currentWorkingMemory.includes(rule.conclusion);
            const allPremisesMet = rule.premises.every((p) =>
              currentWorkingMemory.includes(p)
            );
            const isGoalConclusion = conclusionFact?.category === 'goal';

            return (
              <div key={rule.id} className="space-y-1.5 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      isConclusionInWM
                        ? 'bg-violet-500/14 text-violet-600 dark:text-violet-300'
                        : allPremisesMet
                        ? 'bg-amber-500/14 text-amber-600 dark:text-amber-400'
                        : 'bg-violet-500/[0.06] text-violet-600/70 dark:text-violet-400/70'
                    }`}
                  >
                    {rule.id}
                  </span>
                  <span className="text-muted text-xs">→</span>
                  <span
                    className={`text-[13px] font-medium truncate ${
                      isConclusionInWM
                        ? isGoalConclusion
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-primary'
                        : 'text-secondary'
                    }`}
                  >
                    {conclusionFact?.label ?? rule.conclusion}
                  </span>
                </div>

                {/* Premises checklist */}
                <div className="flex flex-wrap gap-x-3 gap-y-1 pl-1">
                  {rule.premises.map((pId) => {
                    const pFact = getFactById(pId, facts);
                    const isMet = currentWorkingMemory.includes(pId);
                    return (
                      <span
                        key={pId}
                        className={`text-[11px] flex items-center gap-1 ${
                          isMet ? 'text-sky-600 dark:text-sky-400' : 'text-muted'
                        }`}
                      >
                        <span className="text-[10px]">
                          {isMet ? '✓' : '·'}
                        </span>
                        <span>{pFact?.label ?? pId}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </aside>
  );
};
