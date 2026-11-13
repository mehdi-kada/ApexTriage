'use client';

import React, { useState, useEffect } from 'react';
import {
  Language,
  FactDefinition,
  RuleDefinition,
  RuleTier,
  FactCategory,
} from '@/lib/engine/types';
import { DICTIONARY, formatTemplate } from '@/lib/i18n';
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
  language: Language;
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
  language,
  facts,
  rules,
  onAddRule,
  onDeleteRule,
  onAddFact,
  onDeleteFact,
  onResetDefaults,
}) => {
  const t = DICTIONARY[language];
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
      setRuleError(t.ruleBuilder.errRuleIdRequired);
      return;
    }
    if (rules.some((r) => r.id === trimmedId)) {
      setRuleError(formatTemplate(t.ruleBuilder.errRuleExists, { id: trimmedId }));
      return;
    }
    if (newRulePremises.length === 0) {
      setRuleError(t.ruleBuilder.errPremiseRequired);
      return;
    }
    if (!newRuleConclusion) {
      setRuleError(t.ruleBuilder.errConclusionRequired);
      return;
    }
    if (newRulePremises.includes(newRuleConclusion)) {
      setRuleError(t.ruleBuilder.errConclusionInPremises);
      return;
    }

    const createdRule: RuleDefinition = {
      id: trimmedId,
      premises: newRulePremises,
      conclusion: newRuleConclusion,
      tier: newRuleTier,
      description: {
        en:
          newRuleDesc.trim() ||
          `IF (${newRulePremises.join(' AND ')}) THEN ${newRuleConclusion}`,
      },
    };

    onAddRule(createdRule);

    // Reset Form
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
      setFactError(t.ruleBuilder.errFactIdRequired);
      return;
    }
    if (facts.some((f) => f.id === sanitizedId)) {
      setFactError(formatTemplate(t.ruleBuilder.errFactExists, { id: sanitizedId }));
      return;
    }
    if (!newFactLabel.trim()) {
      setFactError(t.ruleBuilder.errLabelRequired);
      return;
    }

    const createdFact: FactDefinition = {
      id: sanitizedId,
      label: {
        en: newFactLabel.trim(),
      },
      description: {
        en: newFactDesc.trim() || newFactLabel.trim(),
      },
      category: newFactCategory,
      defaultInitial: newFactDefaultInitial,
      mutuallyExclusiveWith: newFactMutexWith ? [newFactMutexWith] : undefined,
    };

    onAddFact(createdFact);

    // Reset Form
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

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 select-none">
      {/* Slide-over Architectural Drawer */}
      <div className="w-full max-w-2xl h-full bg-canvas border-l border-hairline flex flex-col shadow-none">
        {/* Drawer Header */}
        <div className="h-[52px] border-b border-hairline px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2.5">
            <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
            <div>
              <h2 className="font-mono text-xs uppercase font-bold tracking-wider text-primary">
                {t.ruleBuilder.modalTitle}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-muted hover:text-primary transition-colors border border-hairline rounded-none"
            title={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs & Reset Action */}
        <div className="border-b border-hairline px-6 flex items-center justify-between shrink-0 bg-surface/40">
          <div className="flex space-x-6">
            <button
              type="button"
              onClick={() => setActiveTab('rules')}
              className={`py-3 font-mono text-xs uppercase tracking-wider border-b-2 transition-colors ${
                activeTab === 'rules'
                  ? 'border-emerald-500 text-primary font-bold'
                  : 'border-transparent text-muted hover:text-secondary'
              }`}
            >
              {t.ruleBuilder.tabRules} ({rules.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('facts')}
              className={`py-3 font-mono text-xs uppercase tracking-wider border-b-2 transition-colors ${
                activeTab === 'facts'
                  ? 'border-emerald-500 text-primary font-bold'
                  : 'border-transparent text-muted hover:text-secondary'
              }`}
            >
              {t.ruleBuilder.tabFacts} ({facts.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (window.confirm(t.ruleBuilder.resetConfirmText)) {
                onResetDefaults();
              }
            }}
            className="flex items-center space-x-1.5 text-[11px] font-mono text-zinc-500 hover:text-red-400 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">{t.ruleBuilder.resetToDefaultBtn}</span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {activeTab === 'rules' ? (
            <>
              {/* Form: Add New Production Rule */}
              <section className="space-y-4">
                <div className="section-header">{t.ruleBuilder.newRuleBtn}</div>
                {ruleError && (
                  <div className="p-2 border border-red-800 bg-red-950/30 text-red-400 text-xs font-mono flex items-center space-x-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{ruleError}</span>
                  </div>
                )}
                <form onSubmit={handleCreateRule} className="space-y-4 font-mono text-xs">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Rule ID */}
                    <div>
                      <label className="block text-muted text-[10px] uppercase mb-1">
                        {t.ruleBuilder.ruleIdLabel}
                      </label>
                      <input
                        type="text"
                        value={newRuleId}
                        onChange={(e) => setNewRuleId(e.target.value)}
                        className="w-full bg-transparent border border-hairline px-3 py-1.5 text-primary text-xs focus:outline-none focus:border-zinc-500 rounded-none"
                        placeholder="R6"
                      />
                    </div>

                    {/* Operational Tier */}
                    <div>
                      <label className="block text-muted text-[10px] uppercase mb-1">
                        {t.ruleBuilder.ruleTierLabel}
                      </label>
                      <select
                        value={newRuleTier}
                        onChange={(e) => setNewRuleTier(e.target.value as RuleTier)}
                        className="w-full bg-surface border border-hairline px-3 py-1.5 text-primary text-xs focus:outline-none focus:border-zinc-500 rounded-none cursor-pointer"
                      >
                        <option value="sensor_abstraction">
                          {t.ruleBuilder.tierSensor}
                        </option>
                        <option value="diagnostic">
                          {t.ruleBuilder.tierDiagnostic}
                        </option>
                        <option value="dispatch">
                          {t.ruleBuilder.tierDispatch}
                        </option>
                      </select>
                    </div>
                  </div>

                  {/* Premises Selection (Conjunction AND) */}
                  <div>
                    <label className="block text-muted text-[10px] uppercase mb-1.5 flex items-center justify-between">
                      <span>{t.ruleBuilder.premisesLabel}</span>
                      <span className="text-zinc-500 font-mono text-[10px]">
                        {formatTemplate(t.ruleBuilder.selectedCount, { count: newRulePremises.length })}
                      </span>
                    </label>
                    <div className="border border-hairline max-h-40 overflow-y-auto p-2 grid grid-cols-1 gap-1">
                      {facts.map((fact) => {
                        const isSelected = newRulePremises.includes(fact.id);
                        return (
                          <div
                            key={fact.id}
                            onClick={() => handleTogglePremise(fact.id)}
                            className={`px-2 py-1 flex items-center justify-between cursor-pointer border ${
                              isSelected
                                ? 'border-emerald-600 bg-emerald-950/20 text-emerald-300'
                                : 'border-transparent text-secondary hover:bg-zinc-900/40'
                            }`}
                          >
                            <span className="truncate">{fact.label[language]}</span>
                            <span className="font-mono text-[10px] text-zinc-500 shrink-0 ml-2">
                              {fact.id}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Conclusion Selection */}
                  <div>
                    <label className="block text-muted text-[10px] uppercase mb-1">
                      {t.ruleBuilder.conclusionLabel}
                    </label>
                    <select
                      value={newRuleConclusion}
                      onChange={(e) => setNewRuleConclusion(e.target.value)}
                      className="w-full bg-surface border border-hairline px-3 py-1.5 text-primary text-xs focus:outline-none focus:border-zinc-500 rounded-none cursor-pointer"
                    >
                      {facts.map((fact) => (
                        <option key={fact.id} value={fact.id}>
                          {fact.label[language]} ({fact.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-muted text-[10px] uppercase mb-1">
                      {t.ruleBuilder.descLabel}
                    </label>
                    <input
                      type="text"
                      value={newRuleDesc}
                      onChange={(e) => setNewRuleDesc(e.target.value)}
                      placeholder="IF (...) THEN (...)"
                      className="w-full bg-transparent border border-hairline px-2.5 py-1 text-primary text-xs focus:outline-none focus:border-zinc-500 rounded-none"
                    />
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs uppercase tracking-wider font-semibold transition-colors flex items-center justify-center space-x-2 rounded-none"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.ruleBuilder.submitRule}</span>
                  </button>
                </form>
              </section>

              {/* Existing Rules Ledger */}
              <section className="space-y-3 pt-4 border-t border-hairline">
                <div className="section-header">{t.ruleBuilder.existingRulesTitle}</div>
                <div className="divide-y divide-hairline border-t border-b border-hairline">
                  {rules.map((rule) => {
                    const isCanonical = isCanonicalRule(rule.id);
                    return (
                      <div key={rule.id} className="py-3 space-y-1.5 font-mono text-xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-primary">{rule.id}</span>
                            <span
                              className={`text-[9px] uppercase px-1.5 py-0.5 border ${
                                rule.tier === 'sensor_abstraction'
                                  ? 'border-sky-500 text-sky-400'
                                  : rule.tier === 'dispatch'
                                  ? 'border-amber-500 text-amber-400'
                                  : 'border-zinc-700 text-zinc-400'
                              }`}
                            >
                              {rule.tier}
                            </span>
                            {isCanonical ? (
                              <span className="text-[9px] text-zinc-600">{t.ruleBuilder.baseTag}</span>
                            ) : (
                              <span className="text-[9px] text-emerald-400">{t.ruleBuilder.customTag}</span>
                            )}
                          </div>

                          {!isCanonical && (
                            <button
                              type="button"
                              onClick={() => onDeleteRule(rule.id)}
                              className="text-muted hover:text-red-400 p-1 transition-colors"
                              title={t.common.delete}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="text-secondary text-[11px] leading-relaxed">
                          <span className="text-muted">{t.ruleBuilder.ifWord}</span> (
                          {rule.premises.join(' ∧ ')}){' '}
                          <span className="text-muted">→</span>{' '}
                          <span className="text-emerald-400 font-semibold">
                            {rule.conclusion}
                          </span>
                        </div>

                        <div className="text-[10px] text-muted italic">
                          {rule.description[language]}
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
                <div className="section-header">{t.ruleBuilder.newFactBtn}</div>
                {factError && (
                  <div className="p-2 border border-red-800 bg-red-950/30 text-red-400 text-xs font-mono flex items-center space-x-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{factError}</span>
                  </div>
                )}
                <form onSubmit={handleCreateFact} className="space-y-4 font-mono text-xs">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Fact ID */}
                    <div>
                      <label className="block text-muted text-[10px] uppercase mb-1">
                        {t.ruleBuilder.factIdLabel}
                      </label>
                      <input
                        type="text"
                        value={newFactId}
                        onChange={(e) => setNewFactId(e.target.value)}
                        placeholder="ex: oil_leak"
                        className="w-full bg-transparent border border-hairline px-3 py-1.5 text-primary text-xs focus:outline-none focus:border-zinc-500 rounded-none"
                      />
                    </div>

                    {/* Category */}
                    <div>
                      <label className="block text-muted text-[10px] uppercase mb-1">
                        {t.ruleBuilder.factCategoryLabel}
                      </label>
                      <select
                        value={newFactCategory}
                        onChange={(e) =>
                          setNewFactCategory(e.target.value as FactCategory)
                        }
                        className="w-full bg-surface border border-hairline px-3 py-1.5 text-primary text-xs focus:outline-none focus:border-zinc-500 rounded-none cursor-pointer"
                      >
                        <option value="observation">observation</option>
                        <option value="context">context</option>
                        <option value="resource">resource</option>
                        <option value="intermediate">intermediate</option>
                        <option value="goal">goal</option>
                      </select>
                    </div>
                  </div>

                  {/* Label & Description */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-muted text-[10px] uppercase mb-1">
                        {t.ruleBuilder.factLabel}
                      </label>
                      <input
                        type="text"
                        value={newFactLabel}
                        onChange={(e) => setNewFactLabel(e.target.value)}
                        placeholder="Casing oil leakage"
                        className="w-full bg-transparent border border-hairline px-2.5 py-1 text-primary text-xs focus:outline-none focus:border-zinc-500 rounded-none"
                      />
                    </div>
                    <div>
                      <label className="block text-muted text-[10px] uppercase mb-1">
                        {t.ruleBuilder.factDesc}
                      </label>
                      <input
                        type="text"
                        value={newFactDesc}
                        onChange={(e) => setNewFactDesc(e.target.value)}
                        placeholder="Acoustic or thermal sensor detecting oil leakage"
                        className="w-full bg-transparent border border-hairline px-2.5 py-1 text-primary text-xs focus:outline-none focus:border-zinc-500 rounded-none"
                      />
                    </div>
                  </div>

                  {/* Mutually Exclusive With */}
                  <div>
                    <label className="block text-muted text-[10px] uppercase mb-1">
                      {t.ruleBuilder.factMutualExclusionLabel} {t.ruleBuilder.optionalSuffix}
                    </label>
                    <select
                      value={newFactMutexWith}
                      onChange={(e) => setNewFactMutexWith(e.target.value)}
                      className="w-full bg-surface border border-hairline px-3 py-1.5 text-primary text-xs focus:outline-none focus:border-zinc-500 rounded-none cursor-pointer"
                    >
                      <option value="">{t.ruleBuilder.noExclusion}</option>
                      {facts.map((fact) => (
                        <option key={fact.id} value={fact.id}>
                          {fact.label[language]} ({fact.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Default Initial Checkbox */}
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="defaultInitial"
                      checked={newFactDefaultInitial}
                      onChange={(e) => setNewFactDefaultInitial(e.target.checked)}
                      className="rounded-none accent-emerald-500 cursor-pointer"
                    />
                    <label
                      htmlFor="defaultInitial"
                      className="text-secondary text-[11px] cursor-pointer"
                    >
                      {t.ruleBuilder.factDefaultInitialLabel}
                    </label>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs uppercase tracking-wider font-semibold transition-colors flex items-center justify-center space-x-2 rounded-none"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.ruleBuilder.submitFact}</span>
                  </button>
                </form>
              </section>

              {/* Existing Facts Ledger */}
              <section className="space-y-3 pt-4 border-t border-hairline">
                <div className="section-header">{t.ruleBuilder.existingFactsTitle}</div>
                <div className="divide-y divide-hairline border-t border-b border-hairline">
                  {facts.map((fact) => {
                    const isCanonical = isCanonicalFact(fact.id);
                    return (
                      <div key={fact.id} className="py-2.5 flex items-center justify-between font-mono text-xs">
                        <div className="min-w-0 pr-3">
                          <div className="flex items-center space-x-2">
                            <span className="font-semibold text-primary truncate">
                              {fact.label[language]}
                            </span>
                            <span className="text-[9px] uppercase px-1 border border-zinc-700 text-zinc-400">
                              {fact.category}
                            </span>
                            {fact.mutuallyExclusiveWith && fact.mutuallyExclusiveWith.length > 0 && (
                              <span className="text-[9px] text-amber-400">
                                mutex: {fact.mutuallyExclusiveWith.join(', ')}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-muted">ID: {fact.id}</div>
                        </div>

                        {!isCanonical && (
                          <button
                            type="button"
                            onClick={() => onDeleteFact(fact.id)}
                            className="text-muted hover:text-red-400 p-1 transition-colors shrink-0"
                            title={t.common.delete}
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
