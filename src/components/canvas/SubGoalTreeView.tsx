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

function collectUniquePhase1Nodes(node?: SubGoalNode): SubGoalNode[] {
  if (!node) return [];
  const seen = new Set<string>();
  const result: SubGoalNode[] = [];

  function visit(n: SubGoalNode) {
    if (n.status === 'deduced_phase1' && !seen.has(n.factId)) {
      seen.add(n.factId);
      result.push(n);
    }
    n.children.forEach(visit);
  }

  visit(node);
  return result;
}

function findTreeNodeByFactId(
  node: SubGoalNode | undefined,
  factId: string
): SubGoalNode | undefined {
  if (!node) return undefined;
  if (node.factId === factId) return node;
  for (const child of node.children) {
    const match = findTreeNodeByFactId(child, factId);
    if (match) return match;
  }
  return undefined;
}

export function buildSubGoalTreeCaption({
  treeMode,
  mixedTree,
  backwardTree,
  targetGoalId,
  facts,
  rules,
  language,
}: {
  treeMode: 'mixed' | 'backward';
  mixedTree?: SubGoalNode;
  backwardTree?: SubGoalNode;
  targetGoalId: string;
  facts: FactDefinition[];
  rules: RuleDefinition[];
  language: Language;
}): string {
  const mixedDepth = calculateTreeDepth(mixedTree);
  const backwardDepth = calculateTreeDepth(backwardTree);
  const getLabel = (id: string) =>
    facts.find((f) => f.id === id)?.label[language] ?? id;
  const goalLabel = getLabel(targetGoalId);
  const phase1Nodes = collectUniquePhase1Nodes(mixedTree);

  if (phase1Nodes.length > 0) {
    const phase1FactLabels = phase1Nodes
      .map((n) => `"${getLabel(n.factId)}"`)
      .join(', ');
    const phase1RuleIds = phase1Nodes
      .map(
        (n) =>
          (
            rules.find(
              (r) => r.conclusion === n.factId && r.tier === 'sensor_abstraction'
            ) ?? rules.find((r) => r.conclusion === n.factId)
          )?.id
      )
      .filter((id): id is string => Boolean(id))
      .join(', ');

    if (mixedDepth < backwardDepth) {
      if (treeMode === 'mixed') {
        return `Mixed Chaining pre-deduces ${phase1FactLabels} in Phase 1${
          phase1RuleIds ? ` (via ${phase1RuleIds})` : ''
        }, so backward search stops at Depth ${mixedDepth} instead of ${backwardDepth}.`;
      }

      const bwNode = findTreeNodeByFactId(backwardTree, phase1Nodes[0].factId);
      if (bwNode?.expandedViaRuleId && bwNode.children.length > 0) {
        const leafLabels = bwNode.children
          .map((c) => `"${getLabel(c.factId)}"`)
          .join(' and ');
        return `Pure Backward Chaining starts with no pre-deduced facts, so it must expand ${bwNode.expandedViaRuleId} down to ${leafLabels} at Depth ${backwardDepth}.`;
      }

      return `Pure Backward Chaining starts with no pre-deduced facts, so it must recurse down to Depth ${backwardDepth} instead of stopping at Depth ${mixedDepth}.`;
    }

    if (treeMode === 'mixed') {
      return `Mixed Chaining pre-deduces ${phase1FactLabels} in Phase 1${
        phase1RuleIds ? ` (via ${phase1RuleIds})` : ''
      }, while parallel branches keep max tree depth at ${mixedDepth}.`;
    }

    return `Pure Backward Chaining expands ${phase1FactLabels} from base observations, reaching Depth ${backwardDepth}.`;
  }

  const activeTree = treeMode === 'mixed' ? mixedTree : backwardTree;
  const activeDepth = treeMode === 'mixed' ? mixedDepth : backwardDepth;

  if (activeTree?.status === 'unproven') {
    return `No Phase 1 sensor-abstraction rules apply to "${goalLabel}". Both Mixed and Pure Backward stop at Depth ${activeDepth} with "${goalLabel}" unproven.`;
  }

  return `No Phase 1 sensor-abstraction facts appear on the "${goalLabel}" proof path, so both Mixed and Pure Backward resolve it at Depth ${activeDepth}.`;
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

  const mixedDepth = mixedTree ? calculateTreeDepth(mixedTree) : 0;
  const backwardDepth = backwardTree ? calculateTreeDepth(backwardTree) : 0;

  const takeawayCaption = buildSubGoalTreeCaption({
    treeMode,
    mixedTree: mixedTree ?? (treeMode === 'mixed' ? currentTree : undefined),
    backwardTree: backwardTree ?? (treeMode === 'backward' ? currentTree : undefined),
    targetGoalId,
    facts,
    rules,
    language,
  });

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
          {takeawayCaption}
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
        <div className="flex items-start justify-center">
          {node.children.map((childNode, idx) => {
            const isMultiple = node.children.length > 1;
            const isFirst = idx === 0;
            const isLast = idx === node.children.length - 1;

            return (
              <div
                key={childNode.id}
                className={`relative flex flex-col items-center ${
                  isMultiple ? 'px-2.5 sm:px-4' : ''
                }`}
              >
                {isMultiple && !isFirst && (
                  <div className="absolute top-0 left-0 right-1/2 h-[1px] bg-hairline" />
                )}
                {isMultiple && !isLast && (
                  <div className="absolute top-0 left-1/2 right-0 h-[1px] bg-hairline" />
                )}
                <div className="w-[1px] h-4 bg-hairline" />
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
            );
          })}
        </div>
      )}
    </div>
  );
};
