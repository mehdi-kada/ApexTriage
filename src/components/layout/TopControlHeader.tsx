'use client';

import React from 'react';
import {
  InferenceStrategy,
  FactDefinition,
} from '@/lib/engine/types';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';

export interface TopControlHeaderProps {
  theme: 'dark' | 'light';
  onThemeToggle: () => void;
  strategy: InferenceStrategy;
  onStrategyChange: (strategy: InferenceStrategy) => void;
  targetGoalId: string;
  onTargetGoalChange: (goalId: string) => void;
  goals: FactDefinition[];
  isGoalProven: boolean;
  isEvaluating: boolean;
  currentStepIndex: number;
  totalSteps: number;
  isPlaying: boolean;
  onPlayPause: () => void;
  onStepToStart: () => void;
  onStepBackward: () => void;
  onStepForward: () => void;
  onStepToEnd: () => void;
  onOpenRuleBuilder: () => void;
}

export const TopControlHeader: React.FC<TopControlHeaderProps> = ({
  theme,
  onThemeToggle,
  strategy,
  onStrategyChange,
  targetGoalId,
  onTargetGoalChange,
  goals,
  isGoalProven,
  isEvaluating,
  currentStepIndex,
  totalSteps,
  isPlaying,
  onPlayPause,
  onStepToStart,
  onStepBackward,
  onStepForward,
  onStepToEnd,
  onOpenRuleBuilder,
}) => {
  return (
    <header className="h-16 shrink-0 border-b border-hairline bg-canvas/95 backdrop-blur-md px-4 xl:px-6 flex items-center justify-between gap-3 xl:gap-6 select-none">
      {/* Left: Goal Selector + Verdict Pill */}
      <div className="flex items-center gap-2.5 xl:gap-4 min-w-0 flex-1">
        {/* Borderless Goal Selector Pill */}
        <div className="relative inline-flex items-center rounded-full bg-surface hover:bg-surface-hover transition-colors min-w-0 max-w-[230px] overflow-hidden">
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium pl-3.5 pr-1 hidden xl:inline shrink-0 pointer-events-none">
            Goal
          </span>
          <select
            value={targetGoalId}
            onChange={(e) => onTargetGoalChange(e.target.value)}
            aria-label="Target Diagnostic Goal"
            className="w-full min-w-0 appearance-none bg-transparent pl-3.5 xl:pl-1 pr-7 py-1.5 text-xs font-medium text-primary focus:outline-none cursor-pointer truncate"
          >
            {goals.map((g) => (
              <option key={g.id} value={g.id} className="bg-canvas text-primary">
                {g.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-muted absolute right-2.5 pointer-events-none" />
        </div>

        {/* Soft Borderless Verdict Pill */}
        <div
          className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] font-semibold tracking-wide shrink-0 ${
            isEvaluating
              ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
              : isGoalProven
              ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
              : 'bg-red-500/12 text-red-600 dark:text-red-400'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full inline-block shrink-0 ${
              isEvaluating
                ? 'bg-amber-500'
                : isGoalProven
                ? 'bg-emerald-500'
                : 'bg-red-500'
            }`}
          />
          <span>
            {isEvaluating ? 'EVALUATING' : isGoalProven ? 'PROVEN' : 'UNPROVEN'}
          </span>
        </div>
      </div>

      {/* Center: Borderless Pill Strategy Switcher */}
      <div className="flex items-center bg-surface rounded-full p-1 gap-0.5 shrink-0">
        {(
          [
            {
              id: 'mixed',
              label: 'Mixed',
              title: 'Mixed Chaining (Immediate Phase 1 + Goal-Directed Phase 2)',
            },
            {
              id: 'forward',
              label: 'Forward',
              title: 'Pure Forward Chaining (Fact Saturation)',
            },
            {
              id: 'backward',
              label: 'Backward',
              title: 'Pure Backward Chaining (Recursive Sub-goals)',
            },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onStrategyChange(item.id)}
            title={item.title}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
              strategy === item.id
                ? 'bg-elevated text-primary shadow-sm font-semibold'
                : 'text-muted hover:text-primary'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Right: Playback Controls + Edit Rules + Theme */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-surface rounded-full p-1 gap-0.5">
            <button
              type="button"
              onClick={onStepToStart}
              disabled={currentStepIndex <= 0}
              className="w-7 h-7 rounded-full flex items-center justify-center text-muted hover:text-primary hover:bg-surface-hover disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
              title="First step"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onStepBackward}
              disabled={currentStepIndex <= 0}
              className="w-7 h-7 rounded-full flex items-center justify-center text-muted hover:text-primary hover:bg-surface-hover disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
              title="Previous step"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onPlayPause}
              disabled={totalSteps <= 1}
              className="px-3 py-1 rounded-full bg-elevated hover:bg-surface-hover text-primary shadow-sm disabled:opacity-30 transition-colors flex items-center gap-1.5 text-xs font-medium"
              title={
                isPlaying
                  ? 'Pause trace'
                  : currentStepIndex >= totalSteps - 1
                  ? 'Replay reasoning steps from Step 1'
                  : 'Play trace'
              }
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current text-indigo-500 dark:text-indigo-400" />
                  <span className="hidden md:inline">Pause</span>
                </>
              ) : totalSteps > 1 && currentStepIndex >= totalSteps - 1 ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                  <span className="hidden md:inline">Replay</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current text-indigo-500 dark:text-indigo-400" />
                  <span className="hidden md:inline">Play</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onStepForward}
              disabled={currentStepIndex >= totalSteps - 1}
              className="w-7 h-7 rounded-full flex items-center justify-center text-muted hover:text-primary hover:bg-surface-hover disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
              title="Next step"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onStepToEnd}
              disabled={currentStepIndex >= totalSteps - 1}
              className="w-7 h-7 rounded-full flex items-center justify-center text-muted hover:text-primary hover:bg-surface-hover disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
              title="Last step"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="font-mono text-xs text-muted tabular-nums whitespace-nowrap px-1">
            <span className="text-primary font-semibold">
              {totalSteps > 0 ? currentStepIndex + 1 : 0}
            </span>
            <span className="mx-1">/</span>
            <span>{totalSteps}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenRuleBuilder}
          className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface hover:bg-surface-hover text-secondary hover:text-primary transition-colors text-xs font-medium"
          title="Knowledge Base Builder"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
          <span className="hidden xl:inline">Edit Rules</span>
        </button>

        <button
          type="button"
          onClick={onThemeToggle}
          className="w-9 h-9 rounded-full flex items-center justify-center bg-surface hover:bg-surface-hover text-muted hover:text-primary transition-colors"
          title={theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
          aria-label={theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-zinc-700" />
          )}
        </button>
      </div>
    </header>
  );
};
