'use client';

import React from 'react';
import {
  Language,
  InferenceStrategy,
  FactDefinition,
} from '@/lib/engine/types';
import { DICTIONARY } from '@/lib/i18n';
import {
  Play,
  Pause,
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
  language?: Language;
  onLanguageChange?: (lang: Language) => void;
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
  language = 'en',
  onLanguageChange,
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
  const t = DICTIONARY[language];

  const progressPercent =
    totalSteps > 1
      ? Math.round((currentStepIndex / (totalSteps - 1)) * 100)
      : totalSteps === 1
      ? 100
      : 0;

  return (
    <header className="relative h-14 shrink-0 border-b border-hairline bg-canvas px-4 flex items-center justify-between gap-4 select-none">
      {/* 2px Scrubber Progress Line at the very bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-hairline-subtle z-20 pointer-events-none">
        <div
          className="h-full bg-emerald-500 transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Left: Brand + Goal Selector + Verdict */}
      <div className="flex items-center gap-4 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-2.5 h-2.5 bg-emerald-500 inline-block shrink-0" />
          <span className="font-sans text-sm font-semibold tracking-tight text-primary">
            ApexTriage
          </span>
        </div>

        <div className="h-4 w-px bg-hairline shrink-0" />

        {/* Target Goal Selector */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs text-muted hidden sm:inline shrink-0">
            Goal:
          </span>
          <div className="relative inline-flex items-center">
            <select
              value={targetGoalId}
              onChange={(e) => onTargetGoalChange(e.target.value)}
              aria-label={t.header.targetGoalLabel}
              className="appearance-none bg-surface border border-hairline px-3 py-1.5 pr-7 text-xs font-medium text-primary focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              {goals.map((g) => (
                <option key={g.id} value={g.id} className="bg-canvas text-primary">
                  {g.label[language]}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted absolute right-2 pointer-events-none" />
          </div>
        </div>

        {/* Clear Verdict Badge */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 border text-xs font-mono font-semibold shrink-0 ${
            isEvaluating
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-500'
              : isGoalProven
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
              : 'border-red-500/40 bg-red-500/10 text-red-500'
          }`}
        >
          <span
            className={`w-2 h-2 inline-block shrink-0 ${
              isEvaluating
                ? 'bg-amber-500'
                : isGoalProven
                ? 'bg-emerald-500'
                : 'bg-red-500'
            }`}
          />
          <span>
            {isEvaluating
              ? t.header.verdictEvaluating
              : isGoalProven
              ? t.header.verdictProven
              : t.header.verdictUnproven}
          </span>
        </div>
      </div>

      {/* Center: Strategy Switch + Step Playback */}
      <div className="flex items-center gap-4 shrink-0">
        {/* Strategy Segmented Switch */}
        <div className="flex items-center bg-surface border border-hairline p-0.5">
          {(
            [
              { id: 'mixed', label: 'Mixed', title: t.header.strategyMixed },
              { id: 'forward', label: 'Forward', title: t.header.strategyForward },
              { id: 'backward', label: 'Backward', title: t.header.strategyBackward },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onStrategyChange(item.id)}
              title={item.title}
              className={`px-3 py-1 text-xs font-medium transition-colors ${
                strategy === item.id
                  ? 'bg-canvas text-primary border border-hairline font-semibold'
                  : 'text-muted hover:text-primary border border-transparent'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Timeline Scrubber */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center border border-hairline bg-surface">
            <button
              type="button"
              onClick={onStepToStart}
              disabled={currentStepIndex <= 0}
              className="p-1.5 text-muted hover:text-primary disabled:opacity-30 transition-colors"
              title={t.header.stepToStart}
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onStepBackward}
              disabled={currentStepIndex <= 0}
              className="p-1.5 text-muted hover:text-primary disabled:opacity-30 transition-colors border-l border-hairline"
              title={t.header.stepBackward}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onPlayPause}
              disabled={totalSteps <= 1}
              className="px-2.5 py-1.5 text-primary hover:text-emerald-500 disabled:opacity-30 transition-colors flex items-center border-x border-hairline"
              title={isPlaying ? t.header.pause : t.header.play}
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={onStepForward}
              disabled={currentStepIndex >= totalSteps - 1}
              className="p-1.5 text-muted hover:text-primary disabled:opacity-30 transition-colors border-r border-hairline"
              title={t.header.stepForward}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onStepToEnd}
              disabled={currentStepIndex >= totalSteps - 1}
              className="p-1.5 text-muted hover:text-primary disabled:opacity-30 transition-colors"
              title={t.header.stepToEnd}
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="font-mono text-xs text-muted tabular-nums whitespace-nowrap">
            <span className="text-primary font-semibold">
              {totalSteps > 0 ? currentStepIndex + 1 : 0}
            </span>
            <span className="mx-1">/</span>
            <span>{totalSteps}</span>
          </div>
        </div>
      </div>

      {/* Right: Utility Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenRuleBuilder}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-hairline bg-surface text-secondary hover:text-primary transition-colors text-xs font-medium"
          title={t.ruleBuilder.modalTitle}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-500" />
          <span className="hidden xl:inline">Edit Rules</span>
        </button>

        <button
          type="button"
          onClick={onThemeToggle}
          className="p-1.5 border border-hairline bg-surface text-muted hover:text-primary transition-colors"
          title={theme === 'dark' ? t.header.themeLight : t.header.themeDark}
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
