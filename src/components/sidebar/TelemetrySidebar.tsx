'use client';

import React from 'react';
import {
  Language,
  FactDefinition,
  ScenarioPreset,
  ReasoningStep,
  RuleDefinition,
} from '@/lib/engine/types';
import { SCENARIO_PRESETS, getFactById } from '@/lib/engine/tp3-knowledge-base';
import { DICTIONARY, formatTemplate } from '@/lib/i18n';
import { Activity, Gauge, Cpu, Check, AlertCircle } from 'lucide-react';

export interface TelemetrySidebarProps {
  language: Language;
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

  const backwardProvenAtStep = currentStep
    ? currentStep.backwardProvenSnapshot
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
  const initialBaseFactsInWM = currentWorkingMemory.filter((id) =>
    initialFactIds.includes(id)
  );

  const derivedFactsInWM = currentWorkingMemory.filter(
    (id) => !initialFactIds.includes(id)
  );

  // Helper to find which rule derived a fact
  const getDeductionSource = (factId: string) => {
    const isPhase1 = forwardDeducedAtStep.includes(factId);
    // Find rule with conclusion = factId
    const rule = rules.find((r) => r.conclusion === factId);
    const ruleId = rule ? rule.id : 'R?';
    return {
      ruleId,
      tier: rule?.tier ?? 'diagnostic',
      isPhase1,
    };
  };

  return (
    <aside className="h-full flex flex-col py-5 overflow-y-auto select-none bg-canvas">
      {/* ------------------------------------------------------------- */}
      {/* Zone 1: Operational Scenario Presets                          */}
      {/* ------------------------------------------------------------- */}
      <section className="px-5 pb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="section-header flex items-center space-x-1.5">
            <Activity className="w-3.5 h-3.5 text-zinc-400" />
            <span>{t.sidebar.operationalScenariosTitle}</span>
          </span>
          <span className="font-mono text-[10px] text-muted">
            {formatTemplate(t.sidebar.presetsCount, { count: SCENARIO_PRESETS.length })}
          </span>
        </div>
        <p className="text-xs text-muted leading-relaxed font-sans mb-3">
          {t.sidebar.scenariosSubtitle}
        </p>

        {/* Presets List with Space-Based 2px Left Hairline Indicators */}
        <div className="space-y-1.5">
          {SCENARIO_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`w-full text-left px-3 py-2.5 transition-colors border-l-2 ${
                  isActive
                    ? 'border-emerald-500 bg-zinc-900/60 text-primary'
                    : 'border-transparent hover:border-zinc-700 hover:bg-zinc-900/30 text-secondary'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`font-mono text-xs ${
                      isActive ? 'font-semibold text-primary' : 'text-secondary'
                    }`}
                  >
                    {preset.name[language]}
                  </span>
                  <span className="font-mono text-[10px] text-muted uppercase">
                    {preset.targetGoalId === 'priority_intervention' ? 'R3·PRIORITY' : 'R5·COOLING'}
                  </span>
                </div>
                <p className="text-[11px] text-muted line-clamp-2 leading-relaxed">
                  {preset.description[language]}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Structural Hairline Divider */}
      <div className="h-px w-full bg-hairline" />

      {/* ------------------------------------------------------------- */}
      {/* Zone 2: Open Sensor & Context Ledger                          */}
      {/* ------------------------------------------------------------- */}
      <section className="px-5 py-6 space-y-6">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="section-header flex items-center space-x-1.5">
              <Gauge className="w-3.5 h-3.5 text-zinc-400" />
              <span>{t.sidebar.sensorsLedgerTitle}</span>
            </span>
            <span className="font-mono text-[10px] text-muted tabular-nums">
              {activeFactIds.length} {t.sidebar.activeCount}
            </span>
          </div>
          <p className="text-xs text-muted leading-relaxed font-sans">
            {t.sidebar.sensorsLedgerSubtitle}
          </p>
        </div>

        {/* Specialized Pressure Loop (Mutual Exclusion Enforcer) */}
        <div className="pt-2">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[11px] text-secondary font-medium tracking-wide uppercase">
              {t.sidebar.pressureStateLabel}
            </span>
            <span className="font-mono text-[10px] text-zinc-500">MUTEX</span>
          </div>

          {/* 3-Way Architectural Flat Switch */}
          <div className="grid grid-cols-3 border border-hairline divide-x divide-hairline">
            <button
              type="button"
              onClick={() => onSetPressureState('normal')}
              className={`py-2 px-1 text-center transition-colors font-mono text-[11px] flex flex-col items-center justify-center space-y-1 ${
                pressureState === 'normal'
                  ? 'bg-zinc-800 text-white font-medium'
                  : 'text-muted hover:text-primary hover:bg-zinc-900/50'
              }`}
            >
              <div className="flex items-center space-x-1.5">
                <span
                  className={`w-2 h-2 rounded-none inline-block ${
                    pressureState === 'normal' ? 'bg-emerald-500' : 'bg-zinc-700'
                  }`}
                />
                <span>{t.sidebar.pressureNormal}</span>
              </div>
              <span className="text-[9px] text-zinc-500 tabular-nums">4.5 - 5.5 bar</span>
            </button>

            <button
              type="button"
              onClick={() => onSetPressureState('low')}
              className={`py-2 px-1 text-center transition-colors font-mono text-[11px] flex flex-col items-center justify-center space-y-1 ${
                pressureState === 'low'
                  ? 'bg-red-950/40 text-red-300 font-medium border-t border-b border-red-500/40'
                  : 'text-muted hover:text-primary hover:bg-zinc-900/50'
              }`}
            >
              <div className="flex items-center space-x-1.5">
                <span
                  className={`w-2 h-2 rounded-none inline-block ${
                    pressureState === 'low' ? 'bg-red-500' : 'bg-zinc-700'
                  }`}
                />
                <span>{t.sidebar.pressureLow}</span>
              </div>
              <span className="text-[9px] text-zinc-500 tabular-nums">&lt; 3.0 bar</span>
            </button>

            <button
              type="button"
              onClick={() => onSetPressureState('unknown')}
              className={`py-2 px-1 text-center transition-colors font-mono text-[11px] flex flex-col items-center justify-center space-y-1 ${
                pressureState === 'unknown'
                  ? 'bg-zinc-800 text-white font-medium'
                  : 'text-muted hover:text-primary hover:bg-zinc-900/50'
              }`}
            >
              <div className="flex items-center space-x-1.5">
                <span
                  className={`w-2 h-2 rounded-none inline-block ${
                    pressureState === 'unknown' ? 'bg-amber-500' : 'bg-zinc-700'
                  }`}
                />
                <span>{t.sidebar.pressureUnknown}</span>
              </div>
              <span className="text-[9px] text-zinc-500">{t.sidebar.pressureSensorOff}</span>
            </button>
          </div>
          <p className="text-[10px] text-zinc-500 mt-1.5 font-mono">
            * {formatTemplate(t.sidebar.mutuallyExclusiveNote, { other: 'normal_pressure ↔ low_pressure' })}
          </p>
        </div>

        {/* Raw Observation Sensors Ledger */}
        <div className="space-y-2 pt-2">
          <div className="font-mono text-[10px] text-muted uppercase tracking-wider">
            {t.sidebar.observationSensorsTitle}
          </div>
          <div className="divide-y divide-hairline-subtle border-t border-b border-hairline-subtle">
            {observationFacts.map((fact) => {
              const isActive = activeFactIds.includes(fact.id);
              return (
                <div
                  key={fact.id}
                  className="py-2.5 flex items-center justify-between space-x-3 cursor-pointer group"
                  onClick={() => onToggleFact(fact.id)}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-none shrink-0 ${
                        isActive ? 'bg-emerald-500' : 'bg-zinc-800'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-xs text-primary truncate group-hover:text-emerald-400 transition-colors">
                        {fact.label[language]}
                      </div>
                      <div className="font-mono text-[10px] text-muted truncate">
                        ID: {fact.id}
                      </div>
                    </div>
                  </div>

                  {/* Space-Based Flat Toggle Switch */}
                  <div
                    className={`w-8 h-4 shrink-0 border relative flex items-center p-0.5 transition-colors ${
                      isActive
                        ? 'border-emerald-500 bg-emerald-950/40'
                        : 'border-hairline bg-zinc-900'
                    }`}
                  >
                    <div
                      className={`w-3 h-3 rounded-none transition-transform duration-150 ${
                        isActive
                          ? 'bg-emerald-400 translate-x-3.5'
                          : 'bg-zinc-600 translate-x-0'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Operational Context & Resources Ledger */}
        <div className="space-y-2 pt-2">
          <div className="font-mono text-[10px] text-muted uppercase tracking-wider flex items-center justify-between">
            <span>{t.sidebar.contextResourcesTitle}</span>
            <Cpu className="w-3 h-3 text-zinc-500" />
          </div>
          <div className="divide-y divide-hairline-subtle border-t border-b border-hairline-subtle">
            {contextAndResourceFacts.map((fact) => {
              const isActive = activeFactIds.includes(fact.id);
              return (
                <div
                  key={fact.id}
                  className="py-2.5 flex items-center justify-between space-x-3 cursor-pointer group"
                  onClick={() => onToggleFact(fact.id)}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-none shrink-0 ${
                        isActive ? 'bg-emerald-500' : 'bg-zinc-800'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-xs text-primary truncate group-hover:text-emerald-400 transition-colors">
                        {fact.label[language]}
                      </div>
                      <div className="font-mono text-[10px] text-muted truncate">
                        ID: {fact.id} · {fact.category.toUpperCase()}
                      </div>
                    </div>
                  </div>

                  {/* Space-Based Flat Toggle Switch */}
                  <div
                    className={`w-8 h-4 shrink-0 border relative flex items-center p-0.5 transition-colors ${
                      isActive
                        ? 'border-emerald-500 bg-emerald-950/40'
                        : 'border-hairline bg-zinc-900'
                    }`}
                  >
                    <div
                      className={`w-3 h-3 rounded-none transition-transform duration-150 ${
                        isActive
                          ? 'bg-emerald-400 translate-x-3.5'
                          : 'bg-zinc-600 translate-x-0'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Structural Hairline Divider */}
      <div className="h-px w-full bg-hairline" />

      {/* ------------------------------------------------------------- */}
      {/* Zone 3: Working Memory Stream (Chronological State at Scrubber Step) */}
      {/* ------------------------------------------------------------- */}
      <section className="px-5 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <span className="section-header">{t.sidebar.workingMemoryTitle}</span>
          <span className="font-mono text-xs text-emerald-400 tabular-nums">
            {currentWorkingMemory.length} {t.sidebar.factActive}
          </span>
        </div>
        <p className="text-xs text-muted leading-relaxed font-sans">
          {t.sidebar.workingMemorySubtitle}
        </p>

        {/* Initial Base Facts in WM */}
        <div className="space-y-2">
          <div className="font-mono text-[10px] text-muted uppercase tracking-wider flex items-center justify-between">
            <span>{t.sidebar.initialBaseFacts}</span>
            <span className="tabular-nums">({initialBaseFactsInWM.length})</span>
          </div>

          {initialBaseFactsInWM.length === 0 ? (
            <div className="text-xs font-mono text-zinc-600 py-1 italic">
              {t.sidebar.emptyMemory}
            </div>
          ) : (
            <div className="space-y-1 font-mono text-xs">
              {initialBaseFactsInWM.map((factId) => {
                const factDef = getFactById(factId, facts);
                return (
                  <div
                    key={factId}
                    className="flex items-center justify-between py-1 px-2 border-l border-hairline hover:border-emerald-500/50 transition-colors"
                  >
                    <div className="flex items-center space-x-2 truncate">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-none inline-block shrink-0" />
                      <span className="text-secondary truncate">
                        {factDef?.label[language] ?? factId}
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-500 uppercase shrink-0 ml-2">
                      {t.sidebar.baseTag}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Derived Deductions in WM */}
        <div className="space-y-2 pt-2">
          <div className="font-mono text-[10px] text-muted uppercase tracking-wider flex items-center justify-between">
            <span>{t.sidebar.derivedFacts}</span>
            <span className="tabular-nums">({derivedFactsInWM.length})</span>
          </div>

          {derivedFactsInWM.length === 0 ? (
            <div className="text-xs font-mono text-zinc-600 py-1 italic">
              {currentStep && currentStep.stepNumber > 0
                ? t.sidebar.noNewDeductions
                : t.sidebar.awaitingEngine}
            </div>
          ) : (
            <div className="space-y-0.5 font-mono text-xs">
              {derivedFactsInWM.map((factId) => {
                const factDef = getFactById(factId, facts);
                const deduction = getDeductionSource(factId);
                const isP1 = deduction.isPhase1;

                return (
                  <div
                    key={factId}
                    className={`flex items-center justify-between py-1.5 pl-2.5 pr-1 border-l-2 ${
                      isP1 ? 'border-sky-500' : 'border-emerald-500'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-primary truncate">
                        {factDef?.label[language] ?? factId}
                      </div>
                      <div className="text-[10px] text-muted truncate">{factId}</div>
                    </div>
                    <span
                      className={`text-[10px] tabular-nums shrink-0 ml-3 font-medium ${
                        isP1 ? 'text-sky-400' : 'text-emerald-400'
                      }`}
                    >
                      ← {deduction.ruleId} · {isP1 ? 'P1' : 'P2'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </aside>
  );
};
