'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  InferenceStrategy,
  FactDefinition,
  RuleDefinition,
  ScenarioPreset,
} from '@/lib/engine/types';
import {
  DEFAULT_FACTS,
  DEFAULT_RULES,
  DEFAULT_INITIAL_FACT_IDS,
  DEFAULT_TARGET_GOAL_ID,
  getGoals,
  resolveMutualExclusions,
} from '@/lib/engine/knowledge-base';
import { executeInference } from '@/lib/engine/inference-engine';
import { deriveOperationalVerdict } from '@/lib/engine/decision-summary';
import { TopControlHeader } from '@/components/layout/TopControlHeader';
import { TelemetrySidebar } from '@/components/sidebar/TelemetrySidebar';
import { RuleBuilderModal } from '@/components/sidebar/RuleBuilderModal';
import { InferenceGraphCanvas } from '@/components/canvas/InferenceGraphCanvas';
import { SubGoalTreeView } from '@/components/canvas/SubGoalTreeView';
import { AnalyticalInspector } from '@/components/inspector/AnalyticalInspector';
import {
  Network,
  FolderTree,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';

export default function Home() {
  // --------------------------------------------------------------------------
  // Core State
  // --------------------------------------------------------------------------
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [strategy, setStrategy] = useState<InferenceStrategy>('mixed');
  const [targetGoalId, setTargetGoalId] = useState<string>(DEFAULT_TARGET_GOAL_ID);
  const [activeFactIds, setActiveFactIds] = useState<string[]>(DEFAULT_INITIAL_FACT_IDS);
  const [activePresetId, setActivePresetId] = useState<string | null>('nominal');

  // Custom Rules & Facts Base State
  const [facts, setFacts] = useState<FactDefinition[]>(DEFAULT_FACTS);
  const [rules, setRules] = useState<RuleDefinition[]>(DEFAULT_RULES);
  const [isRuleBuilderOpen, setIsRuleBuilderOpen] = useState(false);

  // Canvas View Mode: AND/OR Graph vs Sub-Goal Tree
  const [canvasTab, setCanvasTab] = useState<'graph' | 'tree'>('graph');
  const [isTelemetrySidebarOpen, setIsTelemetrySidebarOpen] = useState(true);
  const [isInspectorOpen, setIsInspectorOpen] = useState(true);

  // Playback / Scrubber State
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const playTimerRef = useRef<NodeJS.Timeout | null>(null);

  // --------------------------------------------------------------------------
  // Theme Toggle Effect
  // --------------------------------------------------------------------------
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [theme]);

  // --------------------------------------------------------------------------
  // Live Inference Execution
  // --------------------------------------------------------------------------
  const inferenceOutput = useMemo(() => {
    return executeInference({
      facts,
      rules,
      initialFactIds: activeFactIds,
      targetGoalId,
      strategy,
    });
  }, [facts, rules, activeFactIds, targetGoalId, strategy]);

  const { result } = inferenceOutput;
  const totalSteps = result.steps.length;

  // Auto-clamp step index when steps change, or jump to end on fresh scenario
  useEffect(() => {
    if (totalSteps > 0) {
      setCurrentStepIndex(totalSteps - 1);
    } else {
      setCurrentStepIndex(0);
    }
    setIsPlaying(false);
  }, [totalSteps, targetGoalId, strategy, activeFactIds]);

  // --------------------------------------------------------------------------
  // Playback Timer
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (isPlaying) {
      playTimerRef.current = setInterval(() => {
        setCurrentStepIndex((prev) => {
          if (prev >= totalSteps - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 850);
    } else if (playTimerRef.current) {
      clearInterval(playTimerRef.current);
      playTimerRef.current = null;
    }

    return () => {
      if (playTimerRef.current) {
        clearInterval(playTimerRef.current);
      }
    };
  }, [isPlaying, totalSteps]);

  // Active step in timeline scrubber
  const currentStep = result.steps[currentStepIndex];

  // Evaluate goal verdict at current step
  const isGoalProvenAtStep = useMemo(() => {
    if (!currentStep) return false;
    return (
      currentStep.workingFactsSnapshot.includes(targetGoalId) ||
      currentStep.backwardProvenSnapshot.includes(targetGoalId)
    );
  }, [currentStep, targetGoalId]);

  const isEvaluating =
    totalSteps > 1 && currentStepIndex < totalSteps - 1 && !isGoalProvenAtStep;

  const operationalVerdict = useMemo(
    () =>
      deriveOperationalVerdict({
        targetGoalId,
        facts,
        strategy,
        isGoalProven: isGoalProvenAtStep,
        isEvaluating,
        workingFactIds: currentStep?.workingFactsSnapshot ?? activeFactIds,
        currentStep,
      }),
    [
      targetGoalId,
      facts,
      strategy,
      isGoalProvenAtStep,
      isEvaluating,
      currentStep,
      activeFactIds,
    ]
  );

  // Available goal facts
  const availableGoals = useMemo(() => {
    return getGoals(facts);
  }, [facts]);

  // --------------------------------------------------------------------------
  // User Actions
  // --------------------------------------------------------------------------
  const handleSelectPreset = (preset: ScenarioPreset) => {
    setActivePresetId(preset.id);
    setActiveFactIds([...preset.initialFactIds]);
    setTargetGoalId(preset.targetGoalId);
    setStrategy(preset.defaultStrategy);
    setIsPlaying(false);
  };

  const handleToggleFact = (factId: string) => {
    setActivePresetId(null); // Custom state
    if (activeFactIds.includes(factId)) {
      setActiveFactIds(activeFactIds.filter((id) => id !== factId));
    } else {
      const resolved = resolveMutualExclusions(activeFactIds, factId, facts);
      setActiveFactIds(resolved);
    }
  };

  const handleSetPressureState = (mode: 'normal' | 'low' | 'unknown') => {
    setActivePresetId(null);
    let updated = activeFactIds.filter(
      (id) => id !== 'normal_pressure' && id !== 'low_pressure'
    );
    if (mode === 'normal') {
      updated.push('normal_pressure');
    } else if (mode === 'low') {
      updated.push('low_pressure');
    }
    setActiveFactIds(updated);
  };

  // Scrubber actions
  const handleStepToStart = () => {
    setIsPlaying(false);
    setCurrentStepIndex(0);
  };

  const handleStepBackward = () => {
    setIsPlaying(false);
    setCurrentStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    setCurrentStepIndex((prev) => Math.min(totalSteps - 1, prev + 1));
  };

  const handleStepToEnd = () => {
    setIsPlaying(false);
    setCurrentStepIndex(totalSteps - 1);
  };

  const handlePlayPause = () => {
    if (currentStepIndex >= totalSteps - 1) {
      setCurrentStepIndex(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  // Rule & Fact Customization Handlers
  const handleAddRule = (newRule: RuleDefinition) => {
    setRules((prev) => [...prev, newRule]);
  };

  const handleDeleteRule = (ruleId: string) => {
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
  };

  const handleAddFact = (newFact: FactDefinition) => {
    const updatedFacts = [...facts, newFact];
    setFacts(updatedFacts);
    if (newFact.defaultInitial) {
      setActiveFactIds((prev) =>
        resolveMutualExclusions(prev, newFact.id, updatedFacts)
      );
    }
  };

  const handleDeleteFact = (factId: string) => {
    setFacts((prev) => prev.filter((f) => f.id !== factId));
    setActiveFactIds((prev) => prev.filter((id) => id !== factId));
    setRules((prev) =>
      prev.filter((r) => r.conclusion !== factId && !r.premises.includes(factId))
    );
    if (targetGoalId === factId) {
      setTargetGoalId(DEFAULT_TARGET_GOAL_ID);
    }
  };

  const handleResetDefaults = () => {
    setFacts(DEFAULT_FACTS);
    setRules(DEFAULT_RULES);
    setActiveFactIds(DEFAULT_INITIAL_FACT_IDS);
    setTargetGoalId(DEFAULT_TARGET_GOAL_ID);
    setActivePresetId('nominal');
    setStrategy('mixed');
  };

  return (
    <div className="flex flex-col h-full w-full bg-canvas text-primary">
      {/* ------------------------------------------------------------- */}
      {/* 1. Top Architectural Control Header                           */}
      {/* ------------------------------------------------------------- */}
      <TopControlHeader
        theme={theme}
        onThemeToggle={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        strategy={strategy}
        onStrategyChange={setStrategy}
        targetGoalId={targetGoalId}
        onTargetGoalChange={setTargetGoalId}
        goals={availableGoals}
        isGoalProven={isGoalProvenAtStep}
        isEvaluating={isEvaluating}
        currentStepIndex={currentStepIndex}
        totalSteps={totalSteps}
        isPlaying={isPlaying}
        onPlayPause={handlePlayPause}
        onStepToStart={handleStepToStart}
        onStepBackward={handleStepBackward}
        onStepForward={handleStepForward}
        onStepToEnd={handleStepToEnd}
        onOpenRuleBuilder={() => setIsRuleBuilderOpen(true)}
      />

      {/* ------------------------------------------------------------- */}
      {/* 2. Main 3-Pane Breathable Workspace                           */}
      {/* ------------------------------------------------------------- */}
      <main className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Telemetry Column */}
        <div
          id="telemetry-sidebar"
          className={`${
            isTelemetrySidebarOpen ? 'w-[280px] xl:w-[300px] shrink-0' : 'hidden'
          } border-r border-hairline min-h-0 overflow-hidden`}
        >
          <TelemetrySidebar
            strategy={strategy}
            activePresetId={activePresetId}
            onSelectPreset={handleSelectPreset}
            facts={facts}
            rules={rules}
            activeFactIds={activeFactIds}
            onToggleFact={handleToggleFact}
            onSetPressureState={handleSetPressureState}
            currentStep={currentStep}
            initialFactIds={activeFactIds}
          />
        </div>

        {/* Center Visual Reasoning Canvas */}
        <section className="flex-1 flex flex-col min-w-0 min-h-0 relative bg-canvas">
          {/* Unified Spacious Canvas Header + Operational Verdict */}
          <div className="border-b border-hairline px-5 py-3 flex items-center justify-between gap-4 shrink-0 bg-canvas">
            {/* Left: Sidebar Toggle + Pill View Switcher */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsTelemetrySidebarOpen((open) => !open)}
                title={isTelemetrySidebarOpen ? 'Collapse input sidebar' : 'Expand input sidebar'}
                aria-label={isTelemetrySidebarOpen ? 'Collapse input sidebar' : 'Expand input sidebar'}
                aria-expanded={isTelemetrySidebarOpen}
                aria-controls="telemetry-sidebar"
                className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-primary hover:bg-surface transition-colors"
              >
                {isTelemetrySidebarOpen ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" />
                )}
              </button>
              <div className="flex items-center bg-surface rounded-full p-1 gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setCanvasTab('graph')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                    canvasTab === 'graph'
                      ? 'bg-elevated text-primary shadow-sm font-semibold'
                      : 'text-muted hover:text-primary'
                  }`}
                >
                  <Network className="w-3.5 h-3.5" />
                  <span>Graph</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCanvasTab('tree')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                    canvasTab === 'tree'
                      ? 'bg-elevated text-primary shadow-sm font-semibold'
                      : 'text-muted hover:text-primary'
                  }`}
                >
                  <FolderTree className="w-3.5 h-3.5" />
                  <span>Goal Tree</span>
                </button>
              </div>
            </div>

            {/* Center: Containerless Operational Verdict */}
            <div className="min-w-0 flex-1 flex flex-col justify-center">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    operationalVerdict.tone === 'proven'
                      ? 'bg-emerald-500'
                      : operationalVerdict.tone === 'evaluating' ||
                        operationalVerdict.tone === 'hold'
                      ? 'bg-amber-500'
                      : 'bg-red-500'
                  }`}
                />
                <span className="text-[13px] font-semibold text-primary truncate">
                  {operationalVerdict.headline}
                </span>
              </div>
              <p className="text-xs text-secondary truncate pl-4 mt-0.5">
                {currentStep && isEvaluating
                  ? `Step ${currentStep.stepNumber} · ${currentStep.explanation}`
                  : operationalVerdict.detail}
              </p>
            </div>

            {/* Right: Phase Hint + Inspector Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              {operationalVerdict.activePhaseHint && (
                <span
                  className={`hidden 2xl:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap ${
                    currentStep?.phase === 'forward_immediate' || strategy === 'forward'
                      ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                      : 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                  }`}
                >
                  {operationalVerdict.activePhaseHint}
                </span>
              )}
              <button
                type="button"
                onClick={() => setIsInspectorOpen((open) => !open)}
                title={isInspectorOpen ? 'Collapse analysis sidebar' : 'Expand analysis sidebar'}
                aria-label={isInspectorOpen ? 'Collapse analysis sidebar' : 'Expand analysis sidebar'}
                aria-expanded={isInspectorOpen}
                aria-controls="analytical-inspector"
                className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-muted hover:text-primary hover:bg-surface transition-colors"
              >
                {isInspectorOpen ? (
                  <PanelRightClose className="w-4 h-4" />
                ) : (
                  <PanelRightOpen className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Interactive Workspace Body: Graph or Tree Canvas */}
          <div className="flex-1 min-h-0 relative flex flex-col overflow-hidden bg-canvas">
            {canvasTab === 'graph' ? (
              <InferenceGraphCanvas
                facts={facts}
                rules={rules}
                initialFactIds={activeFactIds}
                targetGoalId={targetGoalId}
                currentStep={currentStep}
                currentStepIndex={currentStepIndex}
                allSteps={result.steps}
                theme={theme}
                onToggleFact={handleToggleFact}
              />
            ) : (
              <SubGoalTreeView
                currentTree={result.subGoalTree}
                mixedTree={inferenceOutput.comparison.mixed.subGoalTree}
                backwardTree={inferenceOutput.comparison.backward.subGoalTree}
                facts={facts}
                rules={rules}
                targetGoalId={targetGoalId}
                currentStep={currentStep}
                strategy={strategy}
              />
            )}
          </div>
        </section>

        {/* Right Analytical Inspector */}
        <div
          id="analytical-inspector"
          className={`${
            isInspectorOpen ? 'w-[320px] xl:w-[360px] shrink-0' : 'hidden'
          } border-l border-hairline min-h-0 overflow-hidden`}
        >
          <AnalyticalInspector
            strategy={strategy}
            targetGoalId={targetGoalId}
            facts={facts}
            rules={rules}
            currentStepIndex={currentStepIndex}
            onSelectStep={(idx) => {
              setIsPlaying(false);
              setCurrentStepIndex(idx);
            }}
            inferenceResult={result}
            comparison={inferenceOutput.comparison}
            epistemic={inferenceOutput.epistemic}
          />
        </div>
      </main>

      {/* ------------------------------------------------------------- */}
      {/* 3. Knowledge Base & Custom Rules Slide-Over Drawer            */}
      {/* ------------------------------------------------------------- */}
      <RuleBuilderModal
        isOpen={isRuleBuilderOpen}
        onClose={() => setIsRuleBuilderOpen(false)}
        facts={facts}
        rules={rules}
        onAddRule={handleAddRule}
        onDeleteRule={handleDeleteRule}
        onAddFact={handleAddFact}
        onDeleteFact={handleDeleteFact}
        onResetDefaults={handleResetDefaults}
      />
    </div>
  );
}
