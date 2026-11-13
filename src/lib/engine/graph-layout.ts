import {
  FactDefinition,
  RuleDefinition,
  ReasoningStep,
} from './types';
import { getMutuallyExclusiveFacts } from './knowledge-base';
import { Node, Edge } from '@xyflow/react';

export type FactNodeStatus =
  | 'initial_proven'
  | 'deduced_phase1'
  | 'deduced_forward'
  | 'proven_backward'
  | 'active'
  | 'blocked'
  | 'unvisited';

export type RuleNodeStatus =
  | 'fired_phase1'
  | 'fired_phase2'
  | 'active'
  | 'blocked'
  | 'unvisited';

export interface FactNodeData {
  fact: FactDefinition;
  status: FactNodeStatus;
  isActive: boolean;
  hasTargetHandle: boolean;
  hasSourceHandle: boolean;
  isTargetGoal?: boolean;
  mutexLabels?: string[];
  [key: string]: unknown;
}

export interface RuleNodeData {
  rule: RuleDefinition;
  status: RuleNodeStatus;
  isActive: boolean;
  premisesSummary?: string;
  [key: string]: unknown;
}

/**
 * Calculates topological depths for facts and rules.
 * Base facts (not conclusions of any rule) have depth 0.
 * A rule's depth is max(premise fact depths).
 * A deduced fact's depth is max(rule depths that deduce it) + 1.
 */
export function computeTopologicalDepths(
  facts: FactDefinition[],
  rules: RuleDefinition[]
): {
  factDepths: Record<string, number>;
  ruleDepths: Record<string, number>;
} {
  const factDepths: Record<string, number> = {};
  const ruleDepths: Record<string, number> = {};

  // Initialize base facts to depth 0, others to 0
  for (const f of facts) {
    factDepths[f.id] = 0;
  }

  // Iteratively compute depths
  const maxIterations = rules.length + 2;
  for (let iter = 0; iter < maxIterations; iter++) {
    let changed = false;

    for (const rule of rules) {
      const premiseDepths = rule.premises.map((p) => factDepths[p] ?? 0);
      const rDepth = premiseDepths.length > 0 ? Math.max(...premiseDepths) : 0;

      if (ruleDepths[rule.id] !== rDepth) {
        ruleDepths[rule.id] = rDepth;
        changed = true;
      }

      const conclusionCurrentDepth = factDepths[rule.conclusion] ?? 0;
      const conclusionNewDepth = Math.max(conclusionCurrentDepth, rDepth + 1);

      if (conclusionCurrentDepth !== conclusionNewDepth) {
        factDepths[rule.conclusion] = conclusionNewDepth;
        changed = true;
      }
    }

    if (!changed) break;
  }

  return { factDepths, ruleDepths };
}

/**
 * Derives the visual state of a Fact node at a given playback scrubber step.
 */
export function deriveFactStatus(
  factId: string,
  initialFactIds: string[],
  currentStep: ReasoningStep | undefined,
  currentStepIndex: number,
  allSteps: ReasoningStep[],
  targetGoalId: string
): { status: FactNodeStatus; isActive: boolean } {
  if (!currentStep) {
    const isInitial = initialFactIds.includes(factId);
    return {
      status: isInitial ? 'initial_proven' : 'unvisited',
      isActive: false,
    };
  }

  const isActive =
    currentStep.activeNodeIds?.includes(factId) ||
    currentStep.targetFactId === factId;

  // Forward deduced: Phase 1 sweep in Mixed mode vs Pure Forward saturation
  if (currentStep.forwardDeducedSnapshot.includes(factId)) {
    const isPureForward =
      currentStep.phase === 'forward_saturation' ||
      allSteps.some((s) => s.phase === 'forward_saturation');
    return {
      status: isPureForward ? 'deduced_forward' : 'deduced_phase1',
      isActive,
    };
  }

  // Phase 2 backward proven
  if (currentStep.backwardProvenSnapshot.includes(factId)) {
    return { status: 'proven_backward', isActive };
  }

  // Working facts (Initial observations)
  if (currentStep.workingFactsSnapshot.includes(factId)) {
    return { status: 'initial_proven', isActive };
  }

  // Failed / blocked state (checked after proven/working checks so deduced facts never appear missing)
  if (currentStep.failedFactsSnapshot.includes(factId)) {
    return { status: 'blocked', isActive };
  }

  // Target goal at final step failed
  const isFinalStep = currentStepIndex >= allSteps.length - 1;
  if (isFinalStep && factId === targetGoalId) {
    return { status: 'blocked', isActive };
  }

  if (isActive) {
    return { status: 'active', isActive: true };
  }

  return { status: 'unvisited', isActive: false };
}

/**
 * Derives the visual state of a Rule node at a given playback scrubber step.
 */
export function deriveRuleStatus(
  rule: RuleDefinition,
  currentStep: ReasoningStep | undefined,
  currentStepIndex: number,
  allSteps: ReasoningStep[]
): { status: RuleNodeStatus; isActive: boolean } {
  if (!currentStep) {
    return { status: 'unvisited', isActive: false };
  }

  const isActive =
    currentStep.activeNodeIds?.includes(rule.id) ||
    currentStep.ruleId === rule.id;

  // Check if rule fired in current or any prior step
  const priorSteps = allSteps.slice(0, currentStepIndex + 1);
  const firedStep = priorSteps.find(
    (s) => s.action === 'rule_fired' && s.ruleId === rule.id
  );

  if (firedStep) {
    if (firedStep.phase === 'forward_immediate') {
      return { status: 'fired_phase1', isActive };
    }
    return { status: 'fired_phase2', isActive };
  }

  // Check if rule is blocked (evaluated with missing premises, or conclusion failed)
  const isConclusionFailed = currentStep.failedFactsSnapshot.includes(rule.conclusion);
  const blockedStep = priorSteps.find(
    (s) =>
      s.ruleId === rule.id &&
      s.missingFactIds &&
      s.missingFactIds.length > 0
  );

  if (isConclusionFailed || blockedStep) {
    return { status: 'blocked', isActive };
  }

  if (isActive) {
    return { status: 'active', isActive: true };
  }

  return { status: 'unvisited', isActive: false };
}

/**
 * Derives the style for an edge based on connected node states and playback scrubber.
 */
export function deriveEdgeStyle(
  sourceStatus: FactNodeStatus | RuleNodeStatus,
  targetStatus: FactNodeStatus | RuleNodeStatus,
  isSourceActive: boolean,
  isTargetActive: boolean
): {
  stroke: string;
  strokeWidth: number;
  strokeDasharray?: string;
  opacity: number;
} {
  // If either node is blocked/crimson
  if (sourceStatus === 'blocked' || targetStatus === 'blocked') {
    return {
      stroke: '#ef4444', // Crimson
      strokeWidth: 1.5,
      strokeDasharray: '4 4',
      opacity: 0.85,
    };
  }

  // Active evaluation in progress
  if (isSourceActive || isTargetActive || sourceStatus === 'active' || targetStatus === 'active') {
    return {
      stroke: '#f59e0b', // Amber
      strokeWidth: 1.75,
      opacity: 1,
    };
  }

  // Phase 1 Forward sweep
  if (sourceStatus === 'deduced_phase1' || sourceStatus === 'fired_phase1' || targetStatus === 'fired_phase1' || targetStatus === 'deduced_phase1') {
    return {
      stroke: '#0ea5e9', // Sky
      strokeWidth: 1.5,
      opacity: 0.9,
    };
  }

  // Phase 2 / Forward Proven / Initial proven
  const isProvenOrFired = (s: FactNodeStatus | RuleNodeStatus) =>
    s === 'initial_proven' ||
    s === 'deduced_forward' ||
    s === 'proven_backward' ||
    s === 'fired_phase2';

  if (isProvenOrFired(sourceStatus) && isProvenOrFired(targetStatus)) {
    return {
      stroke: '#6366f1', // Indigo
      strokeWidth: 2,
      opacity: 0.92,
    };
  }

  if (isProvenOrFired(sourceStatus)) {
    return {
      stroke: '#6366f1',
      strokeWidth: 1.5,
      opacity: 0.68,
    };
  }

  // Inactive subtle edge
  return {
    stroke: 'var(--border-strong, #3f3f46)',
    strokeWidth: 1.35,
    opacity: 0.42,
  };
}

function formatCompactFactLabel(label: string): string {
  return label.replace(/\s*\([^)]*\)/g, '').trim();
}

function buildRulePremisesSummary(
  rule: RuleDefinition,
  facts: FactDefinition[]
): string {
  return rule.premises
    .map((pId) => {
      const raw = facts.find((f) => f.id === pId)?.label ?? pId;
      return formatCompactFactLabel(raw);
    })
    .join(' ∧ ');
}

/**
 * Builds React Flow Node and Edge collections with topological column placement.
 */
export function buildGraphElements({
  facts,
  rules,
  initialFactIds,
  targetGoalId,
  currentStep,
  currentStepIndex,
  allSteps,
}: {
  facts: FactDefinition[];
  rules: RuleDefinition[];
  initialFactIds: string[];
  targetGoalId: string;
  currentStep: ReasoningStep | undefined;
  currentStepIndex: number;
  allSteps: ReasoningStep[];
}): {
  nodes: Node[];
  edges: Edge[];
} {
  const { factDepths, ruleDepths } = computeTopologicalDepths(facts, rules);

  // Set of facts that are conclusions of rules
  const conclusionFactIds = new Set(rules.map((r) => r.conclusion));
  // Set of facts that are premises in rules
  const premiseFactIds = new Set(rules.flatMap((r) => r.premises));

  // Determine columns for each node
  const columns: Record<number, Array<{ type: 'fact' | 'rule'; id: string }>> = {};

  function addToColumn(col: number, item: { type: 'fact' | 'rule'; id: string }) {
    if (!columns[col]) columns[col] = [];
    if (!columns[col].some((i) => i.id === item.id && i.type === item.type)) {
      columns[col].push(item);
    }
  }

  for (const f of facts) {
    const isBase = !conclusionFactIds.has(f.id);
    const depth = factDepths[f.id] ?? 0;
    const col = isBase ? 0 : depth * 2;
    addToColumn(col, { type: 'fact', id: f.id });
  }

  for (const r of rules) {
    const depth = ruleDepths[r.id] ?? 0;
    const col = depth * 2 + 1;
    addToColumn(col, { type: 'rule', id: r.id });
  }

  // Group pressure facts together at top (cooling branch) above main R4 -> R1 -> R2 -> R3 cascade
  if (columns[0]) {
    const preferredOrder = [
      'low_pressure',
      'normal_pressure',
      'high_temperature',
      'abnormal_noise',
      'critical_equipment',
      'technician_available',
    ];
    columns[0].sort((a, b) => {
      const idxA = preferredOrder.indexOf(a.id);
      const idxB = preferredOrder.indexOf(b.id);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.id.localeCompare(b.id);
    });
  }

  // Compute balanced X coordinates for columns so graph fills canvas legibly
  const columnX: Record<number, number> = {};
  const maxCol = Math.max(0, ...Object.keys(columns).map(Number));

  let currentX = 24;
  for (let c = 0; c <= maxCol; c++) {
    columnX[c] = currentX;
    const isRuleCol = c % 2 === 1;
    const colWidth = isRuleCol ? 112 : 176;
    const gap = 26;
    currentX += colWidth + gap;
  }

  const nodes: Node[] = [];
  const factNodeMap: Record<string, Node> = {};
  const ruleNodeMap: Record<string, Node> = {};
  const placedY: Record<string, number> = {};
  const startY = 24;
  const minVerticalSpacing = 112;

  // Build nodes using barycenter Y alignment to minimize edge crossings
  for (let c = 0; c <= maxCol; c++) {
    const items = columns[c] || [];

    const itemsWithIdeal = items.map((item, idx) => {
      if (c === 0) {
        return { item, idealY: startY + idx * minVerticalSpacing, idx };
      }

      const neighborYs: number[] = [];
      if (item.type === 'rule') {
        const rule = rules.find((r) => r.id === item.id);
        for (const pId of rule?.premises ?? []) {
          if (placedY[`fact:${pId}`] !== undefined) {
            neighborYs.push(placedY[`fact:${pId}`]);
          }
        }
      } else {
        const concludingRules = rules.filter((r) => r.conclusion === item.id);
        for (const r of concludingRules) {
          if (placedY[`rule:${r.id}`] !== undefined) {
            neighborYs.push(placedY[`rule:${r.id}`]);
          }
        }
      }

      const idealY =
        neighborYs.length > 0
          ? Math.round(neighborYs.reduce((sum, v) => sum + v, 0) / neighborYs.length)
          : startY + idx * minVerticalSpacing;

      return { item, idealY, idx };
    });

    if (c > 0) {
      itemsWithIdeal.sort((a, b) => a.idealY - b.idealY || a.idx - b.idx);
    }

    let minAllowedY = startY;
    for (const entry of itemsWithIdeal) {
      const { item, idealY } = entry;
      const x = columnX[c];
      const y = Math.max(minAllowedY, idealY);
      minAllowedY = y + minVerticalSpacing;
      placedY[`${item.type}:${item.id}`] = y;

      if (item.type === 'fact') {
        const fact = facts.find((f) => f.id === item.id);
        if (!fact) continue;

        const { status, isActive } = deriveFactStatus(
          fact.id,
          initialFactIds,
          currentStep,
          currentStepIndex,
          allSteps,
          targetGoalId
        );

        const hasTargetHandle = conclusionFactIds.has(fact.id);
        const hasSourceHandle = premiseFactIds.has(fact.id);
        const mutexIds = getMutuallyExclusiveFacts(fact.id, facts);
        const mutexLabels = mutexIds.map((mId) => {
          const raw = facts.find((f) => f.id === mId)?.label ?? mId;
          return formatCompactFactLabel(raw);
        });

        const node: Node = {
          id: `fact-${fact.id}`,
          type: 'factNode',
          position: { x, y },
          data: {
            fact,
            status,
            isActive,
            hasTargetHandle,
            hasSourceHandle,
            isTargetGoal: fact.id === targetGoalId,
            mutexLabels,
          } as FactNodeData,
        };

        nodes.push(node);
        factNodeMap[fact.id] = node;
      } else {
        const rule = rules.find((r) => r.id === item.id);
        if (!rule) continue;

        const { status, isActive } = deriveRuleStatus(
          rule,
          currentStep,
          currentStepIndex,
          allSteps
        );

        const node: Node = {
          id: `rule-${rule.id}`,
          type: 'ruleNode',
          position: { x, y },
          data: {
            rule,
            status,
            isActive,
            premisesSummary: buildRulePremisesSummary(rule, facts),
          } as RuleNodeData,
        };

        nodes.push(node);
        ruleNodeMap[rule.id] = node;
      }
    }
  }

  // Build Edges
  const edges: Edge[] = [];

  for (const rule of rules) {
    const ruleNode = ruleNodeMap[rule.id];
    if (!ruleNode) continue;
    const ruleData = ruleNode.data as unknown as RuleNodeData;

    // Premise -> Rule edges
    for (const premiseId of rule.premises) {
      const premiseNode = factNodeMap[premiseId];
      if (!premiseNode) continue;
      const premiseData = premiseNode.data as unknown as FactNodeData;

      const style = deriveEdgeStyle(
        premiseData.status,
        ruleData.status,
        premiseData.isActive,
        ruleData.isActive
      );

      edges.push({
        id: `edge-${premiseId}-${rule.id}`,
        source: premiseNode.id,
        target: ruleNode.id,
        type: 'default',
        style: {
          stroke: style.stroke,
          strokeWidth: style.strokeWidth,
          strokeDasharray: style.strokeDasharray,
          opacity: style.opacity,
        },
        animated: ruleData.isActive || premiseData.isActive,
      });
    }

    // Rule -> Conclusion edge
    const conclusionNode = factNodeMap[rule.conclusion];
    if (conclusionNode) {
      const conclusionData = conclusionNode.data as unknown as FactNodeData;

      const style = deriveEdgeStyle(
        ruleData.status,
        conclusionData.status,
        ruleData.isActive,
        conclusionData.isActive
      );

      edges.push({
        id: `edge-${rule.id}-${rule.conclusion}`,
        source: ruleNode.id,
        target: conclusionNode.id,
        type: 'default',
        style: {
          stroke: style.stroke,
          strokeWidth: style.strokeWidth,
          strokeDasharray: style.strokeDasharray,
          opacity: style.opacity,
        },
        animated: ruleData.isActive || conclusionData.isActive,
      });
    }
  }

  return { nodes, edges };
}
