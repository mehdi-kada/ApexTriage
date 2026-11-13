'use client';

import React, { useState, useEffect } from 'react';
import {
  FactDefinition,
  RuleDefinition,
  RuleTier,
  FactCategory,
} from '@/lib/engine/types';
import { DEFAULT_FACTS, DEFAULT_RULES } from '@/lib/engine/knowledge-base';
import {
  X,
  Plus,
  Trash2,
  RotateCcw,
  SlidersHorizontal,
  AlertCircle,
} from 'lucide-react';

export interface RuleBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  facts: FactDefinition[];
  rules: RuleDefinition[];
  onAddRule: (rule: RuleDefinition) => void;
  onDeleteRule: (ruleId: string) => void;
  onAddFact: (fact: FactDefinition) => void;
  onDeleteFact: (factId: string) => void;
  onResetDefaults: () => void;
}

export const RuleBuilderModal: React.FC<RuleBuilderModalProps> = ({
  isOpen,
  onClose,
  facts,
  rules,
  onAddRule,
  onDeleteRule,
  onAddFact,
  onDeleteFact,
  onResetDefaults,
}) => {
  const [activeTab, setActiveTab] = useState<'rules' | 'facts'>('rules');

  // Form State for New Rule
  const [newRuleId, setNewRuleId] = useState(`R${rules.length + 1}`);
  const [newRuleTier, setNewRuleTier] = useState<RuleTier>('diagnostic');
  const [newRulePremises, setNewRulePremises] = useState<string[]>([]);
  const [newRuleConclusion, setNewRuleConclusion] = useState<string>(
    facts[0]?.id ?? ''
  );
  const [newRuleDesc, setNewRuleDesc] = useState('');
  const [ruleError, setRuleError] = useState<string | null>(null);

  useEffect(() => {
    setNewRuleId(`R${rules.length + 1}`);
  }, [rules.length]);

  // Form State for New Fact
  const [newFactId, setNewFactId] = useState('');
  const [newFactCategory, setNewFactCategory] = useState<FactCategory>('observation');
  const [newFactLabel, setNewFactLabel] = useState('');
  const [newFactDesc, setNewFactDesc] = useState('');
  const [newFactDefaultInitial, setNewFactDefaultInitial] = useState(false);
  const [newFactMutexWith, setNewFactMutexWith] = useState<string>('');
  const [factError, setFactError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleTogglePremise = (factId: string) => {
    if (newRulePremises.includes(factId)) {
      setNewRulePremises(newRulePremises.filter((id) => id !== factId));
    } else {
      setNewRulePremises([...newRulePremises, factId]);
    }
  };

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    setRuleError(null);

    const trimmedId = newRuleId.trim().toUpperCase();
    if (!trimmedId) {
      setRuleError('Rule identifier is required.');
      return;
    }
    if (rules.some((r) => r.id === trimmedId)) {
      setRuleError(`A rule with identifier ${trimmedId} already exists.`);
      return;
    }
    if (newRulePremises.length === 0) {
      setRuleError('Select at least one premise.');
      return;
    }
    if (!newRuleConclusion) {
      setRuleError('Select a conclusion fact.');
      return;
    }
    if (newRulePremises.includes(newRuleConclusion)) {
      setRuleError(
        'The conclusion cannot be one of the premises (tautology / immediate cycle).'
      );
      return;
    }

    const createdRule: RuleDefinition = {
      id: trimmedId,
      premises: newRulePremises,
      conclusion: newRuleConclusion,
      tier: newRuleTier,
      description:
        newRuleDesc.trim() ||
        `IF (${newRulePremises.join(' AND ')}) THEN ${newRuleConclusion}`,
    };

    onAddRule(createdRule);

    setNewRuleId(`R${rules.length + 2}`);
    setNewRulePremises([]);
    setNewRuleDesc('');
  };

  const handleCreateFact = (e: React.FormEvent) => {
    e.preventDefault();
    setFactError(null);

    const sanitizedId = newFactId
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');

    if (!sanitizedId) {
      setFactError(
        'Fact identifier is required (lowercase letters, digits, underscores).'
      );
      return;
    }
    if (facts.some((f) => f.id === sanitizedId)) {
      setFactError(`A fact with ID "${sanitizedId}" already exists.`);
      return;
    }
    if (!newFactLabel.trim()) {
      setFactError('Fact label is required.');
      return;
    }

    const createdFact: FactDefinition = {
      id: sanitizedId,
      label: newFactLabel.trim(),
      description: newFactDesc.trim() || newFactLabel.trim(),
      category: newFactCategory,
      defaultInitial: newFactDefaultInitial,
      mutuallyExclusiveWith: newFactMutexWith ? [newFactMutexWith] : undefined,
    };

    onAddFact(createdFact);

    setNewFactId('');
    setNewFactLabel('');
    setNewFactDesc('');
    setNewFactMutexWith('');
    setNewFactDefaultInitial(false);
  };

  const isCanonicalRule = (ruleId: string) => {
    return DEFAULT_RULES.some((r) => r.id === ruleId);
  };

  const isCanonicalFact = (factId: string) => {
    return DEFAULT_FACTS.some((f) => f.id === factId);
  };

  const inputClass = `w-full bg-surface rounded-xl px-3.5 py-2.5 text-primary text-xs focus:outline-none focus:ring-2 ${
    activeTab === 'rules' ? 'focus:ring-violet-500/40' : 'focus:ring-sky-500/40'
  } transition-shadow`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm select-none">
      {/* Floating Slide-Over Sheet */}
      <div className="w-full max-w-2xl h-full sm:h-[calc(100%-1.5rem)] sm:my-3 sm:mr-3 sm:rounded-2xl bg-canvas border border-hairline shadow-2xl flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="h-16 border-b border-hairline px-7 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                activeTab === 'rules'
                  ? 'bg-violet-500/14 text-violet-600 dark:text-violet-400'
                  : 'bg-sky-500/14 text-sky-600 dark:text-sky-400'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-primary">
                Knowledge Base Builder
              </h2>
              <p className="text-[11px] text-muted">
                Add custom facts and production rules (IF... THEN)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-primary hover:bg-surface transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pill Navigation Tabs & Reset Action */}
        <div className="px-7 py-3.5 border-b border-hairline flex items-center justify-between shrink-0">
          <div className="flex items-center bg-surface rounded-full p-1 gap-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('rules')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-2 ${
                activeTab === 'rules'
                  ? 'bg-elevated text-primary shadow-sm font-semibold'
                  : 'text-muted hover:text-primary'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-violet-500 shrink-0" />
              <span>Production Rules ({rules.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('facts')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-2 ${
                activeTab === 'facts'
                  ? 'bg-elevated text-primary shadow-sm font-semibold'
                  : 'text-muted hover:text-primary'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
              <span>Facts Catalog ({facts.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Are you sure you want to restore the default 5 production rules and 11 domain facts?'
                )
              ) {
                onResetDefaults();
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Restore Default Knowledge Base</span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-7 py-6 space-y-9">
          {activeTab === 'rules' ? (
            <>
              {/* Form: Add New Production Rule */}
              <section className="space-y-4">
                <div className="section-header">Create Rule</div>
                {ruleError && (
                  <div className="p-3 rounded-xl bg-red-500/10 text-red-500 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{ruleError}</span>
                  </div>
                )}
                <form onSubmit={handleCreateRule} className="space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-muted text-[11px] font-medium mb-1.5">
                        Rule ID (e.g., R6)
                      </label>
                      <input
                        type="text"
                        value={newRuleId}
                        onChange={(e) => setNewRuleId(e.target.value)}
                        className={inputClass}
                        placeholder="R6"
                      />
                    </div>

                    <div>
                      <label className="block text-muted text-[11px] font-medium mb-1.5">
                        Functional Tier
                      </label>
                      <select
                        value={newRuleTier}
                        onChange={(e) => setNewRuleTier(e.target.value as RuleTier)}
                        className={`${inputClass} cursor-pointer`}
                      >
                        <option value="sensor_abstraction">
                          Sensor Abstraction (Phase 1 eligible)
                        </option>
                        <option value="diagnostic">
                          Diagnostic Junction (Phase 2)
                        </option>
                        <option value="dispatch">
                          Operational Dispatch / Triage
                        </option>
                      </select>
                    </div>
                  </div>

                  {/* Premises Selection */}
                  <div>
                    <label className="text-muted text-[11px] font-medium mb-2 flex items-center justify-between">
                      <span>Premises (AND conjunction)</span>
                      <span className="text-muted tabular-nums">
                        {newRulePremises.length} selected
                      </span>
                    </label>
                    <div className="max-h-44 overflow-y-auto rounded-2xl bg-surface/60 p-2 grid grid-cols-1 gap-1">
                      {facts.map((fact) => {
                        const isSelected = newRulePremises.includes(fact.id);
                        return (
                          <button
                            key={fact.id}
                            type="button"
                            onClick={() => handleTogglePremise(fact.id)}
                            className={`px-3 py-2 rounded-xl flex items-center justify-between text-left transition-colors ${
                              isSelected
                                ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300 font-medium'
                                : 'text-secondary hover:bg-surface'
                            }`}
                          >
                            <span className="truncate">{fact.label}</span>
                            <span className="font-mono text-[10px] text-muted shrink-0 ml-2">
                              {fact.id}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-muted text-[11px] font-medium mb-1.5">
                      Conclusion (Deduced Fact)
                    </label>
                    <select
                      value={newRuleConclusion}
                      onChange={(e) => setNewRuleConclusion(e.target.value)}
                      className={`${inputClass} cursor-pointer`}
                    >
                      {facts.map((fact) => (
                        <option key={fact.id} value={fact.id}>
                          {fact.label} ({fact.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-muted text-[11px] font-medium mb-1.5">
                      Rule Description (Optional)
                    </label>
                    <input
                      type="text"
                      value={newRuleDesc}
                      onChange={(e) => setNewRuleDesc(e.target.value)}
                      placeholder="IF (...) THEN (...)"
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-600 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Rule to Engine</span>
                  </button>
                </form>
              </section>

              {/* Existing Rules Ledger */}
              <section className="space-y-4 pt-6 border-t border-hairline-subtle">
                <div className="section-header">Current Rules in Engine</div>
                <div className="space-y-4">
                  {rules.map((rule) => {
                    const isCanonical = isCanonicalRule(rule.id);
                    const conclusionFact = facts.find((f) => f.id === rule.conclusion);
                    const isGoalConclusion = conclusionFact?.category === 'goal';
                    return (
                      <div key={rule.id} className="py-1 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold px-2 py-0.5 rounded-full bg-violet-500/12 text-violet-600 dark:text-violet-300">
                              {rule.id}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                rule.tier === 'sensor_abstraction'
                                  ? 'bg-sky-500/12 text-sky-600 dark:text-sky-400'
                                  : rule.tier === 'dispatch'
                                  ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                                  : 'bg-violet-500/8 text-violet-600/80 dark:text-violet-300/80'
                              }`}
                            >
                              {rule.tier}
                            </span>
                            {isCanonical ? (
                              <span className="text-[10px] text-muted">BASE</span>
                            ) : (
                              <span className="text-[10px] text-violet-600 dark:text-violet-400 font-medium">
                                CUSTOM
                              </span>
                            )}
                          </div>

                          {!isCanonical && (
                            <button
                              type="button"
                              onClick={() => onDeleteRule(rule.id)}
                              className="text-muted hover:text-red-500 p-1.5 rounded-full hover:bg-red-500/10 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="font-mono text-secondary text-[11px] leading-relaxed">
                          <span className="text-muted">IF</span> (
                          <span className="text-sky-600 dark:text-sky-400">
                            {rule.premises.join(' ∧ ')}
                          </span>
                          ){' '}
                          <span className="text-muted">→</span>{' '}
                          <span
                            className={`font-semibold ${
                              isGoalConclusion
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-sky-600 dark:text-sky-300'
                            }`}
                          >
                            {rule.conclusion}
                          </span>
                        </div>

                        <div className="text-xs text-muted">
                          {rule.description}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            <>
              {/* Form: Add New Fact */}
              <section className="space-y-4">
                <div className="section-header">Create Fact</div>
                {factError && (
                  <div className="p-3 rounded-xl bg-red-500/10 text-red-500 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{factError}</span>
                  </div>
                )}
                <form onSubmit={handleCreateFact} className="space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-muted text-[11px] font-medium mb-1.5">
                        Fact ID (snake_case, e.g., high_current)
                      </label>
                      <input
                        type="text"
                        value={newFactId}
                        onChange={(e) => setNewFactId(e.target.value)}
                        placeholder="ex: oil_leak"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-muted text-[11px] font-medium mb-1.5">
                        Fact Category
                      </label>
                      <select
                        value={newFactCategory}
                        onChange={(e) =>
                          setNewFactCategory(e.target.value as FactCategory)
                        }
                        className={`${inputClass} cursor-pointer`}
                      >
                        <option value="observation">observation</option>
                        <option value="context">context</option>
                        <option value="resource">resource</option>
                        <option value="intermediate">intermediate</option>
                        <option value="goal">goal</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-muted text-[11px] font-medium mb-1.5">
                        Fact Label
                      </label>
                      <input
                        type="text"
                        value={newFactLabel}
                        onChange={(e) => setNewFactLabel(e.target.value)}
                        placeholder="Casing oil leakage"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-muted text-[11px] font-medium mb-1.5">
                        Detailed Description (Optional)
                      </label>
                      <input
                        type="text"
                        value={newFactDesc}
                        onChange={(e) => setNewFactDesc(e.target.value)}
                        placeholder="Acoustic or thermal sensor detecting oil leakage"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-muted text-[11px] font-medium mb-1.5">
                      Mutual exclusion with another fact (Optional)
                    </label>
                    <select
                      value={newFactMutexWith}
                      onChange={(e) => setNewFactMutexWith(e.target.value)}
                      className={`${inputClass} cursor-pointer`}
                    >
                      <option value="">No exclusion</option>
                      {facts.map((fact) => (
                        <option key={fact.id} value={fact.id}>
                          {fact.label} ({fact.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    <input
                      type="checkbox"
                      id="defaultInitial"
                      checked={newFactDefaultInitial}
                      onChange={(e) => setNewFactDefaultInitial(e.target.checked)}
                      className="rounded accent-sky-500 cursor-pointer w-4 h-4"
                    />
                    <label
                      htmlFor="defaultInitial"
                      className="text-secondary text-xs cursor-pointer"
                    >
                      Active by default in nominal scenario
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-600 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Fact to Catalog</span>
                  </button>
                </form>
              </section>

              {/* Existing Facts Ledger */}
              <section className="space-y-4 pt-6 border-t border-hairline-subtle">
                <div className="section-header">Current Facts Declared</div>
                <div className="space-y-3">
                  {facts.map((fact) => {
                    const isCanonical = isCanonicalFact(fact.id);
                    const isGoal = fact.category === 'goal';
                    return (
                      <div key={fact.id} className="py-1 flex items-center justify-between text-xs">
                        <div className="min-w-0 pr-3 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-primary truncate">
                              {fact.label}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                isGoal
                                  ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                                  : 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                              }`}
                            >
                              {fact.category}
                            </span>
                            {fact.mutuallyExclusiveWith && fact.mutuallyExclusiveWith.length > 0 && (
                              <span className="text-[10px] text-amber-600 dark:text-amber-400">
                                mutex: {fact.mutuallyExclusiveWith.join(', ')}
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-muted">{fact.id}</div>
                        </div>

                        {!isCanonical && (
                          <button
                            type="button"
                            onClick={() => onDeleteFact(fact.id)}
                            className="text-muted hover:text-red-500 p-1.5 rounded-full hover:bg-red-500/10 transition-colors shrink-0"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
