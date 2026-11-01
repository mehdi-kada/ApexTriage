'use client';

import React, { useState } from 'react';
import {
  SubGoalNode,
  FactDefinition,
  RuleDefinition,
  ReasoningStep,
  Language,
  InferenceStrategy,
} from '@/lib/engine/types';
import { calculateTreeDepth } from '@/lib/engine/inference-engine';
import { DICTIONARY } from '@/lib/i18n';
import { ChevronDown, ChevronRight, GitBranch, ArrowDown, ShieldCheck, AlertCircle } from 'lucide-react';

export interface SubGoalTreeViewProps {
  currentTree?: SubGoalNode;
  mixedTree?: SubGoalNode;
  backwardTree?: SubGoalNode;
  facts: FactDefinition[];
  rules: RuleDefinition[];
  targetGoalId: string;
  currentStep?: ReasoningStep;
  language: Language;
  strategy: InferenceStrategy;
}

export const SubGoalTreeView: React.FC<SubGoalTreeViewProps> = ({
  currentTree,
  mixedTree,
  backwardTree,
  facts,
  rules,
  targetGoalId,
  currentStep,
  language,
  strategy,
}) => {
  const t = DICTIONARY[language].canvas;

  // Tree mode selector: 'mixed' or 'backward'
  const [treeMode, setTreeMode] = useState<'mixed' | 'backward'>('mixed');
  // Collapsed nodes set (empty by default => all expanded)
  const [collapsedNodeIds, setCollapsedNodeIds] = useState<Set<string>>(new Set());

  // Determine active tree to display
  const activeTree = useMemoTree();
  function useMemoTree(): SubGoalNode | undefined {
    if (treeMode === 'mixed') {
      return mixedTree ?? currentTree;
    }
    return backwardTree ?? currentTree;
  }

  const mixedDepth = mixedTree ? calculateTreeDepth(mixedTree) : 3;
  const backwardDepth = backwardTree ? calculateTreeDepth(backwardTree) : 4;
  const currentDepth = activeTree ? calculateTreeDepth(activeTree) : 0;

  const toggleCollapse = (nodeId: string) => {
    setCollapsedNodeIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    setCollapsedNodeIds(new Set());
  };

  const handleCollapseAll = () => {
    if (!activeTree) return;
    const allIds = new Set<string>();
    function collect(n: SubGoalNode) {
      if (n.children.length > 0) allIds.add(n.id);
      n.children.forEach(collect);
    }
    collect(activeTree);
    setCollapsedNodeIds(allIds);
  };

  if (!activeTree) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-canvas font-mono text-xs text-muted">
        <GitBranch className="w-8 h-8 text-zinc-600 mb-2" />
        <p>No sub-goal tree available.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-canvas overflow-hidden select-none">
      {/* ----------------------------------------------------------- */}
      {/* 1. Sub-Goal Tree Header Bar                                  */}
      {/* ----------------------------------------------------------- */}
      <div className="h-10 shrink-0 border-b border-hairline px-4 flex items-center justify-between bg-canvas/80 font-mono text-xs">
        {/* Left: Mixed vs Pure Backward Toggle */}
        <div className="flex items-center space-x-2">
          <span className="text-[10px] text-muted uppercase tracking-wider hidden sm:inline mr-1">
            Tree Variant:
          </span>
          <div className="flex items-center border border-hairline divide-x divide-hairline">
            <button
              type="button"
              onClick={() => setTreeMode('mixed')}
              className={`px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                treeMode === 'mixed'
                  ? 'bg-zinc-800 text-primary'
                  : 'text-muted hover:text-primary bg-canvas'
              }`}
            >
              Mixed Chaining (Depth {mixedDepth})
            </button>
            <button
              type="button"
              onClick={() => setTreeMode('backward')}
              className={`px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                treeMode === 'backward'
                  ? 'bg-zinc-800 text-primary'
                  : 'text-muted hover:text-primary bg-canvas'
              }`}
            >
              Pure Backward (Depth {backwardDepth})
            </button>
          </div>
        </div>

        {/* Right: Depth Badge & Expand/Collapse Controls */}
        <div className="flex items-center space-x-3 text-[11px]">
          <div className="flex items-center space-x-1.5">
            <span className="text-muted text-[10px] uppercase">
              Depth:
            </span>
            <span className="font-bold text-primary tabular-nums">
              {currentDepth}
            </span>
          </div>

          <div className="flex items-center space-x-1 text-[10px] text-muted">
            <button
              type="button"
              onClick={handleExpandAll}
              className="hover:text-primary transition-colors underline-offset-2 hover:underline"
            >
              Expand All
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={handleCollapseAll}
              className="hover:text-primary transition-colors underline-offset-2 hover:underline"
            >
              Collapse All
            </button>
          </div>
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* 2. Top-Down Schematic Tree Canvas                            */}
      {/* ----------------------------------------------------------- */}
      <div className="flex-1 overflow-auto p-6 md:p-8">
        <div className="min-w-fit flex flex-col items-center">
          <TreeNodeRenderer
            node={activeTree}
            facts={facts}
            rules={rules}
            currentStep={currentStep}
            language={language}
            treeMode={treeMode}
            isRoot={true}
            collapsedNodeIds={collapsedNodeIds}
            onToggleCollapse={toggleCollapse}
          />
        </div>

        {/* ----------------------------------------------------------- */}
        {/* 3. Space-Based Architectural Synthesis Note                 */}
        {/* ----------------------------------------------------------- */}
        <div className="mt-12 pt-6 border-t border-hairline font-mono text-xs max-w-3xl mx-auto space-y-2">
          <div className="text-[10px] tracking-wider uppercase text-muted font-bold flex items-center space-x-1.5">
            <GitBranch className="w-3.5 h-3.5 text-zinc-400" />
            <span>
              Algorithmic Pruning Analysis in Mixed Chaining
            </span>
          </div>
          <p className="text-secondary text-[11px] font-sans leading-relaxed">
            {treeMode === 'mixed'
              ? 'In mixed chaining, abnormal vibration was immediately deduced during the Phase 1 forward sweep via R4. When backward decomposition reaches "Probable failure", the engine verifies "Abnormal vibration" directly from working memory without further recursion. The tree is pruned at Depth 3 (instead of 4).'
              : 'In pure backward chaining, working memory initially lacks pre-deductions. To establish "Abnormal vibration", backward chaining must evaluate candidate rule R4 and descend to the "Abnormal noise" leaf, resulting in Depth 4.'}
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Recursive Top-Down Node Component
// ============================================================================

interface TreeNodeRendererProps {
  node: SubGoalNode;
  facts: FactDefinition[];
  rules: RuleDefinition[];
  currentStep?: ReasoningStep;
  language: Language;
  treeMode: 'mixed' | 'backward';
  isRoot?: boolean;
  collapsedNodeIds: Set<string>;
  onToggleCollapse: (nodeId: string) => void;
}

const TreeNodeRenderer: React.FC<TreeNodeRendererProps> = ({
  node,
  facts,
  rules,
  currentStep,
  language,
  treeMode,
  isRoot = false,
  collapsedNodeIds,
  onToggleCollapse,
}) => {
  const fact = facts.find((f) => f.id === node.factId);
  const rule = node.expandedViaRuleId
    ? rules.find((r) => r.id === node.expandedViaRuleId)
    : undefined;

  const isCollapsed = collapsedNodeIds.has(node.id);
  const hasChildren = node.children && node.children.length > 0;

  // Active step evaluation highlight
  const isActiveInStep =
    currentStep?.activeNodeIds?.includes(node.factId) ||
    currentStep?.targetFactId === node.factId ||
    (node.expandedViaRuleId && currentStep?.ruleId === node.expandedViaRuleId);

  // Status visual tokens
  let borderClass = 'border-hairline';
  let indicatorBg = 'bg-zinc-600';
  let statusBadgeText = '';
  let statusTextColor = 'text-muted';

  switch (node.status) {
    case 'initial_fact':
      borderClass = 'border-emerald-500/80';
      indicatorBg = 'bg-emerald-500';
      statusBadgeText = 'INITIAL FACT';
      statusTextColor = 'text-emerald-400';
      break;
    case 'deduced_phase1': {
      const phase1Rule =
        rules.find((r) => r.conclusion === node.factId && r.tier === 'sensor_abstraction') ??
        rules.find((r) => r.conclusion === node.factId);
      borderClass = 'border-sky-500/80';
      indicatorBg = 'bg-sky-500';
      statusBadgeText = `DEDUCED · PHASE 1${
        phase1Rule ? ` (${phase1Rule.id})` : ''
      }`;
      statusTextColor = 'text-sky-400';
      break;
    }
    case 'proven_backward':
      borderClass = 'border-emerald-500';
      indicatorBg = 'bg-emerald-500';
      statusBadgeText = 'PROVEN · PHASE 2';
      statusTextColor = 'text-emerald-400';
      break;
    case 'unproven':
      borderClass = 'border-red-500/80';
      indicatorBg = 'bg-red-500';
      statusBadgeText = 'UNPROVEN · MISSING PREMISE';
      statusTextColor = 'text-red-400';
      break;
    default:
      borderClass = 'border-hairline';
      indicatorBg = 'bg-zinc-600';
      statusBadgeText = 'UNKNOWN STATUS';
      statusTextColor = 'text-muted';
      break;
  }

  return (
    <div className="flex flex-col items-center">
      {/* --------------------------------------------------------- */}
      {/* Fact Node Card                                            */}
      {/* --------------------------------------------------------- */}
      <div
        className={`relative w-64 md:w-72 rounded-[2px] ${
          isActiveInStep
            ? 'border-[1.5px] border-amber-500 bg-amber-500/5'
            : `border ${borderClass} bg-canvas`
        } p-3 transition-colors duration-150`}
      >
        {/* Top Header: Category & Status */}
        <div className="flex items-center justify-between font-mono text-[9px] mb-1.5 leading-none">
          <span className="text-muted tracking-wider uppercase">
            {isRoot ? 'TARGET GOAL' : fact?.category.toUpperCase() ?? 'FACT'}
          </span>
          <div className="flex items-center space-x-1.5">
            <span className={`w-1.5 h-1.5 rounded-none ${indicatorBg}`} />
            <span className={`font-semibold tracking-tight ${statusTextColor}`}>
              {statusBadgeText}
            </span>
          </div>
        </div>

        {/* Fact Label */}
        <div className="font-sans font-medium text-xs text-primary leading-snug">
          {fact?.label[language] ?? node.factId}
        </div>

        {/* Monospace Fact ID Sub-row */}
        <div className="mt-2 pt-1 border-t border-hairline/60 flex items-center justify-between font-mono text-[10px] text-muted">
          <span className="truncate">{node.factId}</span>
          {hasChildren && (
            <button
              type="button"
              onClick={() => onToggleCollapse(node.id)}
              className="text-secondary hover:text-primary flex items-center space-x-1 p-0.5"
              title={isCollapsed ? 'Expand' : 'Collapse'}
            >
              {isCollapsed ? (
                <ChevronRight className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* --------------------------------------------------------- */}
      {/* Rule Junction (if expanded via a rule)                   */}
      {/* --------------------------------------------------------- */}
      {!isCollapsed && node.expandedViaRuleId && (
        <div className="flex flex-col items-center w-full">
          {/* Vertical Drop Line to Rule Junction */}
          <div className="w-[1px] h-4 bg-hairline" />

          {/* Rule Junction Pill */}
          <div className="px-3 py-1 border border-hairline bg-zinc-950/70 font-mono text-[10px] text-secondary flex items-center space-x-2">
            <span className="text-zinc-500 font-bold">∧</span>
            <span className="font-bold text-primary">
              RULE {node.expandedViaRuleId}
            </span>
            <span className="text-muted text-[9px]">
              ({rule?.premises.join(' ∧ ')} → {rule?.conclusion})
            </span>
          </div>

          {/* Vertical Line below Rule Junction */}
          {hasChildren && <div className="w-[1px] h-4 bg-hairline" />}
        </div>
      )}

      {/* --------------------------------------------------------- */}
      {/* Children Branches (Top-Down Orthogonal Hierarchy)         */}
      {/* --------------------------------------------------------- */}
      {!isCollapsed && hasChildren && (
        <div className="relative flex justify-center pt-2">
          {/* If multiple children, render horizontal spanning hairline rail */}
          {node.children.length > 1 && (
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-hairline" />
          )}

          <div className="flex items-start space-x-6 sm:space-x-8 md:space-x-10">
            {node.children.map((childNode) => (
              <div key={childNode.id} className="relative flex flex-col items-center">
                {/* Vertical drop line into each child */}
                <div className="w-[1px] h-4 bg-hairline -mt-2 mb-2" />

                <TreeNodeRenderer
                  node={childNode}
                  facts={facts}
                  rules={rules}
                  currentStep={currentStep}
                  language={language}
                  treeMode={treeMode}
                  isRoot={false}
                  collapsedNodeIds={collapsedNodeIds}
                  onToggleCollapse={onToggleCollapse}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
