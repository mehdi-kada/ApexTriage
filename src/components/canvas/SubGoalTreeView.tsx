'use client';

import React, { useState, useEffect } from 'react';
import {
  SubGoalNode,
  FactDefinition,
  RuleDefinition,
  ReasoningStep,
  Language,
  InferenceStrategy,
} from '@/lib/engine/types';
import { calculateTreeDepth } from '@/lib/engine/inference-engine';
import { ChevronDown, ChevronRight, GitBranch } from 'lucide-react';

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
  currentStep,
  language,
  strategy,
}) => {
  // Tree mode selector: 'mixed' or 'backward'
  const [treeMode, setTreeMode] = useState<'mixed' | 'backward'>(
    strategy === 'backward' ? 'backward' : 'mixed'
  );
  // Collapsed nodes set (empty by default => all expanded)
  const [collapsedNodeIds, setCollapsedNodeIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (strategy === 'mixed' || strategy === 'backward') {
      setTreeMode(strategy);
    }
  }, [strategy]);

  // Determine active tree to display
  const activeTree =
    treeMode === 'mixed'
      ? mixedTree ?? currentTree
      : backwardTree ?? currentTree;

  const mixedDepth = mixedTree ? calculateTreeDepth(mixedTree) : 3;
  const backwardDepth = backwardTree ? calculateTreeDepth(backwardTree) : 4;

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
      <div className="h-10 shrink-0 border-b border-hairline px-4 flex items-center justify-between bg-canvas text-xs">
        <div className="flex items-center gap-2">
          <span className="text-muted hidden sm:inline">Compare Tree:</span>
          <div className="flex items-center bg-surface border border-hairline p-0.5">
            <button
              type="button"
              onClick={() => setTreeMode('mixed')}
              className={`px-2.5 py-0.5 text-xs font-medium transition-colors ${
                treeMode === 'mixed'
                  ? 'bg-canvas text-primary border border-hairline font-semibold'
                  : 'text-muted hover:text-primary border border-transparent'
              }`}
            >
              Mixed (Depth {mixedDepth})
            </button>
            <button
              type="button"
              onClick={() => setTreeMode('backward')}
              className={`px-2.5 py-0.5 text-xs font-medium transition-colors ${
                treeMode === 'backward'
                  ? 'bg-canvas text-primary border border-hairline font-semibold'
                  : 'text-muted hover:text-primary border border-transparent'
              }`}
            >
              Backward (Depth {backwardDepth})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-muted">
          <button
            type="button"
            onClick={handleExpandAll}
            className="hover:text-primary transition-colors"
          >
            Expand all
          </button>
          <span>/</span>
          <button
            type="button"
            onClick={handleCollapseAll}
            className="hover:text-primary transition-colors"
          >
            Collapse all
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* 2. Top-Down Schematic Tree Canvas                            */}
      {/* ----------------------------------------------------------- */}
      <div className="flex-1 overflow-auto p-6">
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

        {/* Concise Takeaway Note */}
        <div className="mt-8 pt-4 border-t border-hairline text-xs text-secondary max-w-2xl mx-auto text-center">
          {treeMode === 'mixed'
            ? 'Mixed Chaining pre-deduces "Abnormal vibration" in Phase 1 (via R4), so backward search stops at Depth 3 instead of 4.'
            : 'Pure Backward Chaining starts with no pre-deduced facts, so it must expand R4 down to "Abnormal noise" at Depth 4.'}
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

  const isCollapsed = collapsedNodeIds.has(node.id);
  const hasChildren = node.children && node.children.length > 0;

  // Active step evaluation highlight
  const isActiveInStep =
    currentStep?.activeNodeIds?.includes(node.factId) ||
    currentStep?.targetFactId === node.factId ||
    (node.expandedViaRuleId && currentStep?.ruleId === node.expandedViaRuleId);

  // Status visual tokens
  let borderClass = 'border-hairline';
  let indicatorBg = 'bg-zinc-500';
  let statusBadgeText = '';
  let statusTextColor = 'text-muted';

  switch (node.status) {
    case 'initial_fact':
      borderClass = 'border-emerald-500/80';
      indicatorBg = 'bg-emerald-500';
      statusBadgeText = 'Known Fact';
      statusTextColor = 'text-emerald-500';
      break;
    case 'deduced_phase1': {
      const phase1Rule =
        rules.find((r) => r.conclusion === node.factId && r.tier === 'sensor_abstraction') ??
        rules.find((r) => r.conclusion === node.factId);
      borderClass = 'border-sky-500/80';
      indicatorBg = 'bg-sky-500';
      statusBadgeText = `Phase 1${phase1Rule ? ` (${phase1Rule.id})` : ''}`;
      statusTextColor = 'text-sky-500';
      break;
    }
    case 'proven_backward':
      borderClass = 'border-emerald-500';
      indicatorBg = 'bg-emerald-500';
      statusBadgeText = 'Proven';
      statusTextColor = 'text-emerald-500';
      break;
    case 'unproven':
      borderClass = 'border-red-500/80';
      indicatorBg = 'bg-red-500';
      statusBadgeText = 'Missing';
      statusTextColor = 'text-red-500';
      break;
    default:
      borderClass = 'border-hairline';
      indicatorBg = 'bg-zinc-500';
      statusBadgeText = 'Unknown';
      statusTextColor = 'text-muted';
      break;
  }

  return (
    <div className="flex flex-col items-center">
      {/* Fact Node Card */}
      <div
        className={`relative w-56 sm:w-64 rounded-[2px] ${
          isActiveInStep
            ? 'border-[1.5px] border-amber-500 bg-amber-500/10'
            : `border ${borderClass} bg-surface`
        } px-3 py-2.5 transition-colors duration-150`}
      >
        <div className="flex items-center justify-between font-mono text-[10px] mb-1 leading-none">
          <span className="text-muted uppercase">
            {isRoot ? 'Goal' : 'Sub-Goal'}
          </span>
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 ${indicatorBg}`} />
            <span className={`font-semibold ${statusTextColor}`}>
              {statusBadgeText}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="font-sans font-medium text-xs text-primary leading-snug">
            {fact?.label[language] ?? node.factId}
          </div>
          {hasChildren && (
            <button
              type="button"
              onClick={() => onToggleCollapse(node.id)}
              className="text-muted hover:text-primary p-0.5 shrink-0"
              title={isCollapsed ? 'Expand' : 'Collapse'}
            >
              {isCollapsed ? (
                <ChevronRight className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Rule Junction (if expanded via a rule) */}
      {!isCollapsed && node.expandedViaRuleId && (
        <div className="flex flex-col items-center w-full">
          <div className="w-[1px] h-3.5 bg-hairline" />
          <div className="px-2.5 py-0.5 border border-hairline bg-canvas font-mono text-[10px] text-secondary">
            via <span className="font-bold text-primary">Rule {node.expandedViaRuleId}</span> (AND)
          </div>
          {hasChildren && <div className="w-[1px] h-3.5 bg-hairline" />}
        </div>
      )}

      {/* Children Branches */}
      {!isCollapsed && hasChildren && (
        <div className="relative flex justify-center pt-2">
          {node.children.length > 1 && (
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-hairline" />
          )}

          <div className="flex items-start gap-5 sm:gap-8">
            {node.children.map((childNode) => (
              <div key={childNode.id} className="relative flex flex-col items-center">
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
