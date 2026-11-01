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
    <header className="relative h-[52px] shrink-0 border-b border-hairline bg-canvas flex items-stretch select-none">
      {/* 2px Scrubber Progress Line at the very bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-hairline-subtle z-20 pointer-events-none">
        <div
          className="h-full bg-emerald-500 transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Segment 1: Brand & Academic Context */}
      <div className="flex items-center px-4 border-r border-hairline shrink-0 space-x-3">
        <div className="flex items-center space-x-2">
          <span className="w-2.5 h-2.5 bg-emerald-500 rounded-none inline-block shrink-0" />
          <span className="font-mono text-xs tracking-wider uppercase font-bold text-primary">
            ApexTriage
          </span>
        </div>
        <span className="text-muted font-mono text-xs">/</span>
        <span className="font-mono text-[11px] text-muted tracking-tight hidden sm:inline">
          TP 3: Mixed Chaining
        </span>
      </div>

      {/* Verdict Indicator */}
      <div className="flex items-center px-3.5 border-r border-hairline shrink-0">
        <div className="flex items-center space-x-2">
          {isEvaluating ? (
            <>
              <span className="w-2 h-2 bg-amber-500 rounded-none inline-block shrink-0" />
              <span className="font-mono text-[10px] font-semibold tracking-wider text-amber-400 uppercase">
                {t.header.verdictEvaluating}
              </span>
            </>
          ) : isGoalProven ? (
            <>
              <span className="w-2 h-2 bg-emerald-500 rounded-none inline-block shrink-0" />
              <span className="font-mono text-[10px] font-semibold tracking-wider text-emerald-400 uppercase">
                {t.header.verdictProven}
              </span>
            </>
          ) : (
            <>
              <span className="w-2 h-2 bg-red-500 rounded-none inline-block shrink-0" />
              <span className="font-mono text-[10px] font-semibold tracking-wider text-red-400 uppercase">
                {t.header.verdictUnproven}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Segment 2: Inference Strategy Segmented Switch */}
      <div className="flex items-center px-3 border-r border-hairline shrink-0">
        <div className="flex items-center border border-hairline divide-x divide-hairline">
          <button
            type="button"
            onClick={() => onStrategyChange('mixed')}
            className={`px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider transition-colors ${
              strategy === 'mixed'
                ? 'bg-zinc-800 text-white font-semibold'
                : 'text-muted hover:text-primary hover:bg-zinc-900/50'
            }`}
            title={t.header.strategyMixed}
          >
            {t.header.strategyMixedShort}
          </button>
          <button
            type="button"
            onClick={() => onStrategyChange('forward')}
            className={`px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider transition-colors ${
              strategy === 'forward'
                ? 'bg-zinc-800 text-white font-semibold'
                : 'text-muted hover:text-primary hover:bg-zinc-900/50'
            }`}
            title={t.header.strategyForward}
          >
            {t.header.strategyForwardShort}
          </button>
          <button
            type="button"
            onClick={() => onStrategyChange('backward')}
            className={`px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider transition-colors ${
              strategy === 'backward'
                ? 'bg-zinc-800 text-white font-semibold'
                : 'text-muted hover:text-primary hover:bg-zinc-900/50'
            }`}
            title={t.header.strategyBackward}
          >
            {t.header.strategyBackwardShort}
          </button>
        </div>
      </div>

      {/* Segment 3: Target Goal Selector */}
      <div className="flex items-center px-3 border-r border-hairline shrink-0">
        <div className="flex items-center space-x-2">
          <span className="section-header text-[10px] hidden md:inline">
            {t.header.targetGoalLabel}:
          </span>
          <div className="relative inline-flex items-center">
            <select
              value={targetGoalId}
              onChange={(e) => onTargetGoalChange(e.target.value)}
              className="appearance-none bg-transparent border border-hairline px-2.5 py-1 pr-6 font-mono text-[11px] text-primary focus:outline-none focus:border-zinc-500 cursor-pointer rounded-none"
            >
              {goals.map((g) => (
                <option key={g.id} value={g.id} className="bg-zinc-950 text-primary">
                  {g.label[language]} ({g.id})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3 h-3 text-muted absolute right-1.5 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Segment 4: Timeline Scrubber */}
      <div className="flex-1 flex items-center justify-center px-4 border-r border-hairline min-w-0">
        <div className="flex items-center space-x-3">
          {/* Scrubber step buttons */}
          <div className="flex items-center space-x-1 border border-hairline p-0.5">
            <button
              type="button"
              onClick={onStepToStart}
              disabled={currentStepIndex <= 0}
              className="p-1 text-muted hover:text-primary disabled:opacity-30 disabled:hover:text-muted transition-colors rounded-none"
              title={t.header.stepToStart}
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onStepBackward}
              disabled={currentStepIndex <= 0}
              className="p-1 text-muted hover:text-primary disabled:opacity-30 disabled:hover:text-muted transition-colors rounded-none"
              title={t.header.stepBackward}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onPlayPause}
              disabled={totalSteps <= 1}
              className="px-2 py-1 text-primary hover:text-emerald-400 disabled:opacity-30 disabled:hover:text-primary transition-colors flex items-center space-x-1 rounded-none border-x border-hairline"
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
              className="p-1 text-muted hover:text-primary disabled:opacity-30 disabled:hover:text-muted transition-colors rounded-none"
              title={t.header.stepForward}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onStepToEnd}
              disabled={currentStepIndex >= totalSteps - 1}
              className="p-1 text-muted hover:text-primary disabled:opacity-30 disabled:hover:text-muted transition-colors rounded-none"
              title={t.header.stepToEnd}
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Tabular Step Counter */}
          <div className="font-mono text-xs text-muted tabular-nums whitespace-nowrap">
            <span className="text-secondary font-medium uppercase text-[10px] tracking-wider mr-1.5">
              {t.header.stepWord}
            </span>
            <span className="text-primary font-semibold">
              {String(totalSteps > 0 ? currentStepIndex + 1 : 0).padStart(2, '0')}
            </span>
            <span className="text-zinc-600 mx-1">/</span>
            <span>{String(totalSteps).padStart(2, '0')}</span>
          </div>
        </div>
      </div>

      {/* Segment 5: Utility Actions (KB Builder, Theme) */}
      <div className="flex items-center px-3 shrink-0 space-x-2">
        {/* Knowledge Base & Custom Rules Drawer Button */}
        <button
          type="button"
          onClick={onOpenRuleBuilder}
          className="flex items-center space-x-1.5 px-2.5 py-1 border border-hairline text-muted hover:text-primary hover:border-zinc-600 transition-colors rounded-none font-mono text-[11px]"
          title={t.ruleBuilder.modalTitle}
        >
          <SlidersHorizontal className="w-3 h-3 text-emerald-400" />
          <span className="hidden lg:inline">{t.header.rulesEditorBtn}</span>
          <span className="lg:hidden font-mono text-[10px]">KB</span>
        </button>

        {/* Dark / Light Theme Toggle */}
        <button
          type="button"
          onClick={onThemeToggle}
          className="p-1.5 border border-hairline text-muted hover:text-primary transition-colors rounded-none"
          title={theme === 'dark' ? t.header.themeLight : t.header.themeDark}
        >
          {theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-zinc-700" />
          )}
        </button>
      </div>
    </header>
  );
};
