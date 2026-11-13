'use client';

import React from 'react';
import {
  Language,
  FactDefinition,
  ScenarioPreset,
  ReasoningStep,
  RuleDefinition,
  InferenceStrategy,
} from '@/lib/engine/types';
import { SCENARIO_PRESETS, getFactById } from '@/lib/engine/knowledge-base';
import { DICTIONARY } from '@/lib/i18n';

export interface TelemetrySidebarProps {
  language: Language;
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
  language,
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
  const t = DICTIONARY[language];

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
    // Find rule with conclusion = factId
    const rule = rules.find((r) => r.conclusion === factId);
    const ruleId = rule ? rule.id : 'R?';
    return {
      ruleId,
      tier: rule?.tier ?? 'diagnostic',
      isPhase1,
    };
  };

  // Input facts (observations, context, resources) excluding the 2 pressure mutex facts
  const toggleableFacts = [
    ...observationFacts,
    ...contextAndResourceFacts,
  ];

  const activePreset = SCENARIO_PRESETS.find((p) => p.id === activePresetId);

  return (
    <aside className="h-full flex flex-col overflow-y-auto select-none bg-canvas divide-y divide-hairline">
      {/* ------------------------------------------------------------- */}
      {/* Zone 1: Scenario Presets                                      */}
      {/* ------------------------------------------------------------- */}
      <section className="p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="section-header">Scenarios</span>
          <span className="font-mono text-[10px] text-muted">
            {SCENARIO_PRESETS.length} presets
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1">
          {SCENARIO_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`w-full text-left px-3 py-2 transition-colors border-l-2 flex items-center justify-between gap-2 ${
                  isActive
                    ? 'border-emerald-500 bg-surface text-primary font-medium'
                    : 'border-transparent hover:border-hairline hover:bg-surface/60 text-secondary'
                }`}
              >
                <span className="text-xs truncate">{preset.name[language]}</span>
                <span className="font-mono text-[10px] text-muted shrink-0">
                  {preset.targetGoalId === 'priority_intervention' ? 'R3' : 'R5'}
                </span>
              </button>
            );
          })}
        </div>

        {activePreset && (
          <p className="text-[11px] text-muted leading-relaxed pt-1">
            {activePreset.description[language]}
          </p>
        )}
      </section>

      {/* ------------------------------------------------------------- */}
      {/* Zone 2: Input Facts (Click to Toggle)                         */}
      {/* ------------------------------------------------------------- */}
      <section className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="section-header">Input Facts</span>
          <span className="font-mono text-[11px] text-emerald-500 tabular-nums font-medium">
            {activeFactIds.length} active
          </span>
        </div>

        {/* Pressure 3-Way Switch (Normal / Low / Off) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-secondary font-medium">Hydraulic pressure</span>
            <span className="font-mono text-[10px] text-muted">1 of 2 max</span>
          </div>

          <div className="grid grid-cols-3 border border-hairline bg-surface p-0.5 gap-0.5">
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
                  className={`py-1.5 px-2 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
                    selected
                      ? 'bg-canvas text-primary border border-hairline font-semibold'
                      : 'text-muted hover:text-primary border border-transparent'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 inline-block ${
                      selected ? opt.dot : 'bg-zinc-600'
                    }`}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggleable Observation & Context Facts */}
        <div className="divide-y divide-hairline border-t border-b border-hairline">
          {toggleableFacts.map((fact) => {
            const isActive = activeFactIds.includes(fact.id);
            return (
              <button
                key={fact.id}
                type="button"
                onClick={() => onToggleFact(fact.id)}
                className="w-full py-2.5 flex items-center justify-between gap-3 text-left group hover:bg-surface/50 px-1 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-2 h-2 shrink-0 ${
                      isActive ? 'bg-emerald-500' : 'bg-zinc-600 opacity-40'
                    }`}
                  />
                  <span
                    className={`text-xs truncate transition-colors ${
                      isActive
                        ? 'text-primary font-medium'
                        : 'text-muted group-hover:text-secondary'
                    }`}
                  >
                    {fact.label[language]}
                  </span>
                </div>

                <span
                  className={`font-mono text-[10px] px-2 py-0.5 border shrink-0 transition-colors ${
                    isActive
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500 font-semibold'
                      : 'border-hairline text-muted'
                  }`}
                >
                  {isActive ? 'ON' : 'OFF'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* Zone 3: Derived Facts & Rule Checklist                        */}
      {/* ------------------------------------------------------------- */}
      <section className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="section-header">Derived Facts</span>
          <span className="font-mono text-[11px] text-muted tabular-nums">
            {derivedFactsInWM.length} deduced
          </span>
        </div>

        {derivedFactsInWM.length === 0 ? (
          <div className="text-xs text-muted py-1">
            {currentStep && currentStep.stepNumber > 0
              ? t.sidebar.noNewDeductions
              : t.sidebar.awaitingEngine}
          </div>
        ) : (
          <div className="space-y-1.5">
            {derivedFactsInWM.map((factId) => {
              const factDef = getFactById(factId, facts);
              const deduction = getDeductionSource(factId);
              const isP1 = deduction.isPhase1;

              return (
                <div
                  key={factId}
                  className={`flex items-center justify-between py-1.5 px-2.5 border-l-2 bg-surface/50 text-xs ${
                    isP1 ? 'border-sky-500' : 'border-emerald-500'
                  }`}
                >
                  <span className="font-medium text-primary truncate">
                    {factDef?.label[language] ?? factId}
                  </span>
                  <span
                    className={`font-mono text-[10px] shrink-0 ml-2 font-semibold ${
                      isP1 ? 'text-sky-400' : 'text-emerald-400'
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

        {/* Compact Live Rule Reference (R1-R5) */}
        <div className="pt-2 space-y-2">
          <div className="section-header">Rules Overview</div>
          <div className="divide-y divide-hairline border-t border-b border-hairline">
            {rules.map((rule) => {
              const conclusionFact = getFactById(rule.conclusion, facts);
              const isConclusionInWM = currentWorkingMemory.includes(rule.conclusion);
              const allPremisesMet = rule.premises.every((p) =>
                currentWorkingMemory.includes(p)
              );

              return (
                <div key={rule.id} className="py-2 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`font-mono text-[11px] font-bold px-1.5 py-0.5 border ${
                          isConclusionInWM
                            ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500'
                            : allPremisesMet
                            ? 'border-amber-500/50 bg-amber-500/10 text-amber-500'
                            : 'border-hairline text-muted'
                        }`}
                      >
                        {rule.id}
                      </span>
                      <span className="text-muted font-mono text-[10px]">→</span>
                      <span
                        className={`font-medium truncate ${
                          isConclusionInWM ? 'text-primary' : 'text-secondary'
                        }`}
                      >
                        {conclusionFact?.label[language] ?? rule.conclusion}
                      </span>
                    </div>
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
                            isMet ? 'text-emerald-500' : 'text-muted'
                          }`}
                        >
                          <span className="font-mono text-[10px]">
                            {isMet ? '✓' : '·'}
                          </span>
                          <span>{pFact?.label[language] ?? pId}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </aside>
  );
};
