'use client';

import React, { useState, useEffect } from 'react';
import {
  SubGoalNode,
  FactDefinition,
  RuleDefinition,
  ReasoningStep,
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
}: {
  treeMode: 'mixed' | 'backward';
  mixedTree?: SubGoalNode;
  backwardTree?: SubGoalNode;
  targetGoalId: string;
  facts: FactDefinition[];
  rules: RuleDefinition[];
}): string {
  const mixedDepth = calculateTreeDepth(mixedTree);
  const backwardDepth = calculateTreeDepth(backwardTree);
  const getLabel = (id: string) =>
    facts.find((f) => f.id === id)?.label ?? id;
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
  strategy,
}) => {
  const [treeMode, setTreeMode] = useState<'mixed' | 'backward'>(
    strategy === 'backward' ? 'backward' : 'mixed'
  );
  const [collapsedNodeIds, setCollapsedNodeIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (strategy === 'mixed' || strategy === 'backward') {
      setTreeMode(strategy);
    }
  }, [strategy]);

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
      <div className="flex-1 flex flex-col items-center justify-center p-10 text-center bg-canvas text-xs text-muted">
        <GitBranch className="w-8 h-8 text-muted/60 mb-3" />
        <p>No sub-goal tree available.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-canvas overflow-hidden select-none">
      {/* Sub-Goal Tree Header Bar */}
      <div className="shrink-0 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-canvas text-xs">
        <div className="flex items-center gap-3">
          <span className="text-muted hidden lg:inline whitespace-nowrap">Compare Tree</span>
          <div className="flex items-center bg-surface rounded-full p-1 gap-0.5">
            <button
              type="button"
              onClick={() => setTreeMode('mixed')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                treeMode === 'mixed'
                  ? 'bg-elevated text-primary shadow-sm font-semibold'
                  : 'text-muted hover:text-primary'
              }`}
            >
              Mixed (Depth {mixedDepth})
            </button>
            <button
              type="button"
              onClick={() => setTreeMode('backward')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                treeMode === 'backward'
                  ? 'bg-elevated text-primary shadow-sm font-semibold'
                  : 'text-muted hover:text-primary'
              }`}
            >
              Backward (Depth {backwardDepth})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted shrink-0">
          <button
            type="button"
            onClick={handleExpandAll}
            className="px-2.5 py-1 rounded-full hover:bg-surface hover:text-primary transition-colors whitespace-nowrap"
          >
            Expand all
          </button>
          <span className="text-muted/40">·</span>
          <button
            type="button"
            onClick={handleCollapseAll}
            className="px-2.5 py-1 rounded-full hover:bg-surface hover:text-primary transition-colors whitespace-nowrap"
          >
            Collapse all
          </button>
        </div>
      </div>

      {/* Top-Down Schematic Tree Canvas */}
      <div className="flex-1 overflow-auto px-4 py-6">
        <div className="min-w-fit mx-auto flex flex-col items-center">
          <TreeNodeRenderer
            node={activeTree}
            facts={facts}
            rules={rules}
            currentStep={currentStep}
            treeMode={treeMode}
            isRoot={true}
            collapsedNodeIds={collapsedNodeIds}
            onToggleCollapse={toggleCollapse}
          />
        </div>

        {/* Concise Takeaway Note */}
        <p className="mt-10 text-xs text-secondary max-w-xl mx-auto text-center leading-relaxed">
          {takeawayCaption}
        </p>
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
  let borderClass = 'border border-hairline';
  let indicatorBg = 'bg-zinc-500';
  let statusBadgeText = '';
  let statusTextColor = 'text-muted';
  let bgTone = 'bg-surface';

  switch (node.status) {
    case 'initial_fact':
      borderClass = 'border border-sky-500/45';
      bgTone = 'bg-elevated';
      indicatorBg = 'bg-sky-500';
      statusBadgeText = 'Known Fact';
      statusTextColor = 'text-sky-600 dark:text-sky-400';
      break;
    case 'deduced_phase1': {
      const phase1Rule =
        rules.find((r) => r.conclusion === node.factId && r.tier === 'sensor_abstraction') ??
        rules.find((r) => r.conclusion === node.factId);
      borderClass = 'border border-sky-500/65';
      bgTone = 'bg-sky-500/[0.06]';
      indicatorBg = 'bg-sky-500';
      statusBadgeText = `Phase 1${phase1Rule ? ` (${phase1Rule.id})` : ''}`;
      statusTextColor = 'text-sky-600 dark:text-sky-400';
      break;
    }
    case 'proven_backward':
      borderClass = 'border border-emerald-500/55';
      bgTone = 'bg-emerald-500/[0.06]';
      indicatorBg = 'bg-emerald-500';
      statusBadgeText = 'Proven';
      statusTextColor = 'text-emerald-600 dark:text-emerald-400';
      break;
    case 'unproven':
      borderClass = 'border border-red-500/50';
      bgTone = 'bg-red-500/10';
      indicatorBg = 'bg-red-500';
      statusBadgeText = 'Missing';
      statusTextColor = 'text-red-600 dark:text-red-400';
      break;
    default:
      borderClass = 'border border-hairline';
      bgTone = 'bg-surface';
      indicatorBg = 'bg-zinc-500';
      statusBadgeText = 'Unknown';
      statusTextColor = 'text-muted';
      break;
  }

  return (
    <div className="flex flex-col items-center">
      {/* Fact Node Card */}
      <div
        className={`relative w-40 xl:w-[164px] rounded-2xl shadow-sm ${
          isActiveInStep
            ? 'border-[1.5px] border-amber-500/80 bg-amber-500/10'
            : `${borderClass} ${bgTone}`
        } px-3 py-2.5 transition-colors duration-150`}
      >
        <div className="flex items-center justify-between text-[11px] mb-1.5 leading-none">
          <span
            className={
              isRoot
                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                : 'text-sky-600/85 dark:text-sky-400/85 font-medium'
            }
          >
            {isRoot ? 'Goal' : 'Sub-Goal'}
          </span>
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${indicatorBg}`} />
            <span className={`font-medium ${statusTextColor}`}>
              {statusBadgeText}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="font-sans font-medium text-[13px] text-primary leading-snug">
            {fact?.label ?? node.factId}
          </div>
          {hasChildren && (
            <button
              type="button"
              onClick={() => onToggleCollapse(node.id)}
              className="text-muted hover:text-primary p-1 rounded-full hover:bg-surface-hover shrink-0 transition-colors"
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
          <div className="w-[1px] h-4 bg-border-strong" />
          <div className="px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/25 shadow-sm text-[11px] text-violet-700 dark:text-violet-300">
            via <span className="font-semibold">Rule {node.expandedViaRuleId}</span>{' '}
            <span className="text-violet-600/75 dark:text-violet-400/75">(AND)</span>
          </div>
          {hasChildren && <div className="w-[1px] h-4 bg-border-strong" />}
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
                  isMultiple ? 'px-1.5 sm:px-2' : ''
                }`}
              >
                {isMultiple && !isFirst && (
                  <div className="absolute top-0 left-0 right-1/2 h-[1px] bg-border-strong" />
                )}
                {isMultiple && !isLast && (
                  <div className="absolute top-0 left-1/2 right-0 h-[1px] bg-border-strong" />
                )}
                <div className="w-[1px] h-4 bg-border-strong" />
                <TreeNodeRenderer
                  node={childNode}
                  facts={facts}
                  rules={rules}
                  currentStep={currentStep}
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
