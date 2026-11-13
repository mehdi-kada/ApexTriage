import { describe, it, expect } from 'vitest';
import {
  DEFAULT_FACTS,
  DEFAULT_RULES,
  DEFAULT_INITIAL_FACT_IDS,
  DEFAULT_TARGET_GOAL_ID,
  SCENARIO_PRESETS,
} from '@/lib/engine/knowledge-base';
import {
  runMixedChaining,
  runBackwardChaining,
  calculateTreeDepth,
  executeInference,
} from '@/lib/engine/inference-engine';
import {
  computeTopologicalDepths,
  deriveFactStatus,
  deriveRuleStatus,
  deriveEdgeStyle,
  buildGraphElements,
} from '@/lib/engine/graph-layout';
import { FactDefinition, RuleDefinition, ReasoningStep } from '@/lib/engine/types';

describe('Phase 5: Visual Reasoning Canvas & Sub-Goal Tree Workbench', () => {
  describe('1. Topological Layout & Depths Calculation', () => {
    it('computes correct topological depths for default canonical knowledge base', () => {
      const { factDepths, ruleDepths } = computeTopologicalDepths(DEFAULT_FACTS, DEFAULT_RULES);

      // Base facts should have depth 0
      expect(factDepths['high_temperature']).toBe(0);
      expect(factDepths['abnormal_noise']).toBe(0);
      expect(factDepths['normal_pressure']).toBe(0);
      expect(factDepths['low_pressure']).toBe(0);
      expect(factDepths['critical_equipment']).toBe(0);
      expect(factDepths['technician_available']).toBe(0);

      // Tier 1: R4 (abnormal_noise -> abnormal_vibration)
      expect(ruleDepths['R4']).toBe(0);
      expect(factDepths['abnormal_vibration']).toBe(1);

      // Tier 1: R5 (high_temperature AND low_pressure -> cooling_failure)
      expect(ruleDepths['R5']).toBe(0);
      expect(factDepths['cooling_failure']).toBe(1);

      // Tier 2: R1 (high_temperature AND abnormal_vibration -> probable_failure)
      expect(ruleDepths['R1']).toBe(1);
      expect(factDepths['probable_failure']).toBe(2);

      // Tier 3: R2 (probable_failure AND critical_equipment -> high_priority)
      expect(ruleDepths['R2']).toBe(2);
      expect(factDepths['high_priority']).toBe(3);

      // Tier 4: R3 (high_priority AND technician_available -> priority_intervention)
      expect(ruleDepths['R3']).toBe(3);
      expect(factDepths['priority_intervention']).toBe(4);
    });

    it('correctly adapts topological depths when a custom rule extends the cascade', () => {
      const customRule: RuleDefinition = {
        id: 'R_CUSTOM',
        premises: ['priority_intervention'],
        conclusion: 'plant_evacuation',
        tier: 'dispatch',
        description: { en: 'Evacuation' },
      };

      const customFact: FactDefinition = {
        id: 'plant_evacuation',
        label: { en: 'Plant Evacuation' },
        description: { en: 'Emergency shutdown' },
        category: 'goal',
        defaultInitial: false,
      };

      const extendedFacts = [...DEFAULT_FACTS, customFact];
      const extendedRules = [...DEFAULT_RULES, customRule];

      const { factDepths, ruleDepths } = computeTopologicalDepths(extendedFacts, extendedRules);

      expect(ruleDepths['R_CUSTOM']).toBe(4);
      expect(factDepths['plant_evacuation']).toBe(5);
    });
  });

  describe('2. AND/OR Graph Node & Edge Generator', () => {
    it('generates React Flow nodes for all facts and rules in the knowledge base', () => {
      const { nodes, edges } = buildGraphElements({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        currentStep: undefined,
        currentStepIndex: 0,
        allSteps: [],
        language: 'en',
      });

      // 11 facts + 5 rules = 16 nodes
      expect(nodes).toHaveLength(16);

      const factNodes = nodes.filter((n) => n.type === 'factNode');
      const ruleNodes = nodes.filter((n) => n.type === 'ruleNode');

      expect(factNodes).toHaveLength(11);
      expect(ruleNodes).toHaveLength(5);

      // Verify node positions are non-negative and distinct
      nodes.forEach((node) => {
        expect(node.position.x).toBeGreaterThanOrEqual(0);
        expect(node.position.y).toBeGreaterThanOrEqual(0);
      });
    });

    it('generates correct smoothstep edges connecting premises to rule gates and gates to conclusions', () => {
      const { edges } = buildGraphElements({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        currentStep: undefined,
        currentStepIndex: 0,
        allSteps: [],
        language: 'en',
      });

      // R1: 2 premises + 1 conclusion = 3 edges
      // R2: 2 premises + 1 conclusion = 3 edges
      // R3: 2 premises + 1 conclusion = 3 edges
      // R4: 1 premise + 1 conclusion = 2 edges
      // R5: 2 premises + 1 conclusion = 3 edges
      // Total = 14 edges
      expect(edges).toHaveLength(14);

      // Check specific connectivity for R4
      const r4InEdge = edges.find((e) => e.id === 'edge-abnormal_noise-R4');
      const r4OutEdge = edges.find((e) => e.id === 'edge-R4-abnormal_vibration');
      expect(r4InEdge).toBeDefined();
      expect(r4OutEdge).toBeDefined();
      expect(r4InEdge?.source).toBe('fact-abnormal_noise');
      expect(r4InEdge?.target).toBe('rule-R4');
      expect(r4OutEdge?.source).toBe('rule-R4');
      expect(r4OutEdge?.target).toBe('fact-abnormal_vibration');

      // Check specific connectivity for R3
      const r3InEdge1 = edges.find((e) => e.id === 'edge-high_priority-R3');
      const r3InEdge2 = edges.find((e) => e.id === 'edge-technician_available-R3');
      const r3OutEdge = edges.find((e) => e.id === 'edge-R3-priority_intervention');
      expect(r3InEdge1).toBeDefined();
      expect(r3InEdge2).toBeDefined();
      expect(r3OutEdge).toBeDefined();
    });

    it('configures handle presence properly on base, intermediate, and terminal nodes', () => {
      const { nodes } = buildGraphElements({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        currentStep: undefined,
        currentStepIndex: 0,
        allSteps: [],
        language: 'en',
      });

      const noiseNode = nodes.find((n) => n.id === 'fact-abnormal_noise')!;
      const vibrationNode = nodes.find((n) => n.id === 'fact-abnormal_vibration')!;
      const priorityInterventionNode = nodes.find((n) => n.id === 'fact-priority_intervention')!;

      // Base observation: only source handle (never a rule conclusion)
      expect((noiseNode.data as any).hasSourceHandle).toBe(true);
      expect((noiseNode.data as any).hasTargetHandle).toBe(false);

      // Intermediate fact: both source and target handles
      expect((vibrationNode.data as any).hasSourceHandle).toBe(true);
      expect((vibrationNode.data as any).hasTargetHandle).toBe(true);

      // Terminal goal: only target handle (never a premise in default rules)
      expect((priorityInterventionNode.data as any).hasSourceHandle).toBe(false);
      expect((priorityInterventionNode.data as any).hasTargetHandle).toBe(true);
    });
  });

  describe('3. Dynamic Scrubber State Transitions & Node Styling', () => {
    it('correctly shifts node states during nominal Mixed Chaining progression', () => {
      const inference = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        DEFAULT_TARGET_GOAL_ID
      );

      const steps = inference.steps;
      expect(steps.length).toBeGreaterThan(0);

      // Initial Step (Step 0)
      const step0 = steps[0];
      const noiseStatusStep0 = deriveFactStatus(
        'abnormal_noise',
        DEFAULT_INITIAL_FACT_IDS,
        step0,
        0,
        steps,
        DEFAULT_TARGET_GOAL_ID
      );
      expect(noiseStatusStep0.status).toBe('initial_proven');

      // Find the step where R4 fires in Phase 1
      const r4FiredStepIndex = steps.findIndex(
        (s) => s.action === 'rule_fired' && s.ruleId === 'R4'
      );
      expect(r4FiredStepIndex).toBeGreaterThan(-1);

      const r4Step = steps[r4FiredStepIndex];
      const r4RuleStatus = deriveRuleStatus(
        DEFAULT_RULES.find((r) => r.id === 'R4')!,
        r4Step,
        r4FiredStepIndex,
        steps
      );
      expect(r4RuleStatus.status).toBe('fired_phase1');

      const vibrationStatus = deriveFactStatus(
        'abnormal_vibration',
        DEFAULT_INITIAL_FACT_IDS,
        r4Step,
        r4FiredStepIndex,
        steps,
        DEFAULT_TARGET_GOAL_ID
      );
      expect(vibrationStatus.status).toBe('deduced_phase1');

      // Final Step: priority_intervention is proven in Phase 2
      const finalStep = steps[steps.length - 1];
      const goalStatus = deriveFactStatus(
        'priority_intervention',
        DEFAULT_INITIAL_FACT_IDS,
        finalStep,
        steps.length - 1,
        steps,
        DEFAULT_TARGET_GOAL_ID
      );
      expect(goalStatus.status).toBe('proven_backward');
    });

    it('correctly flags blocked facts and rules in negative proof scenario', () => {
      const coolingAuditPreset = SCENARIO_PRESETS.find((p) => p.id === 'cooling_audit')!;
      const inference = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        coolingAuditPreset.initialFactIds,
        coolingAuditPreset.targetGoalId
      );

      expect(inference.success).toBe(false);

      const finalStep = inference.steps[inference.steps.length - 1];

      // low_pressure is not in working memory and caused R5 to fail
      const lowPressureStatus = deriveFactStatus(
        'low_pressure',
        coolingAuditPreset.initialFactIds,
        finalStep,
        inference.steps.length - 1,
        inference.steps,
        'cooling_failure'
      );
      expect(lowPressureStatus.status).toBe('blocked');

      const r5RuleStatus = deriveRuleStatus(
        DEFAULT_RULES.find((r) => r.id === 'R5')!,
        finalStep,
        inference.steps.length - 1,
        inference.steps
      );
      expect(r5RuleStatus.status).toBe('blocked');

      const coolingFailureStatus = deriveFactStatus(
        'cooling_failure',
        coolingAuditPreset.initialFactIds,
        finalStep,
        inference.steps.length - 1,
        inference.steps,
        'cooling_failure'
      );
      expect(coolingFailureStatus.status).toBe('blocked');
    });

    it('derives appropriate edge styling corresponding to node states', () => {
      // Emerald edge for proven facts
      const provenEdgeStyle = deriveEdgeStyle('initial_proven', 'fired_phase2', false, false);
      expect(provenEdgeStyle.stroke).toBe('#10b981');
      expect(provenEdgeStyle.strokeDasharray).toBeUndefined();

      // Sky edge for Phase 1 deduction
      const phase1EdgeStyle = deriveEdgeStyle('initial_proven', 'fired_phase1', false, false);
      expect(phase1EdgeStyle.stroke).toBe('#0ea5e9');

      // Amber edge for active evaluation
      const activeEdgeStyle = deriveEdgeStyle('active', 'active', true, true);
      expect(activeEdgeStyle.stroke).toBe('#f59e0b');

      // Crimson dashed edge for blocked/failed rule
      const blockedEdgeStyle = deriveEdgeStyle('blocked', 'blocked', false, false);
      expect(blockedEdgeStyle.stroke).toBe('#ef4444');
      expect(blockedEdgeStyle.strokeDasharray).toBe('4 4');

      // Hairline edge for unvisited nodes
      const unvisitedEdgeStyle = deriveEdgeStyle('unvisited', 'unvisited', false, false);
      expect(unvisitedEdgeStyle.opacity).toBeLessThan(0.6);
    });
  });

  describe('4. Sub-Goal Decomposition Tree Structure & Mixed vs Backward Pruning', () => {
    it('confirms Mixed Chaining tree truncates at Depth 3 due to Phase 1 memory resolution', () => {
      const output = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        strategy: 'mixed',
      });

      const mixedTree = output.comparison.mixed.subGoalTree!;
      expect(mixedTree).toBeDefined();

      const depth = calculateTreeDepth(mixedTree);
      expect(depth).toBe(3);

      // Root is priority_intervention via R3
      expect(mixedTree.factId).toBe('priority_intervention');
      expect(mixedTree.expandedViaRuleId).toBe('R3');
      expect(mixedTree.children).toHaveLength(2);

      // Level 1: high_priority via R2, technician_available [leaf]
      const highPriorityNode = mixedTree.children.find((c) => c.factId === 'high_priority')!;
      expect(highPriorityNode).toBeDefined();
      expect(highPriorityNode.expandedViaRuleId).toBe('R2');

      // Level 2: probable_failure via R1
      const probableFailureNode = highPriorityNode.children.find(
        (c) => c.factId === 'probable_failure'
      )!;
      expect(probableFailureNode).toBeDefined();
      expect(probableFailureNode.expandedViaRuleId).toBe('R1');

      // Level 3: abnormal_vibration is resolved directly from Phase 1 working memory!
      const vibrationNode = probableFailureNode.children.find(
        (c) => c.factId === 'abnormal_vibration'
      )!;
      expect(vibrationNode).toBeDefined();
      expect(vibrationNode.status).toBe('deduced_phase1');
      // In mixed chaining, vibrationNode has 0 children because it did not recurse into R4
      expect(vibrationNode.children).toHaveLength(0);
    });

    it('confirms Pure Backward Chaining tree recurses through R4 down to Depth 4', () => {
      const output = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        strategy: 'backward',
      });

      const backwardTree = output.comparison.backward.subGoalTree!;
      expect(backwardTree).toBeDefined();

      const depth = calculateTreeDepth(backwardTree);
      expect(depth).toBe(4);

      // Navigate to abnormal_vibration in the pure backward tree
      const highPriorityNode = backwardTree.children.find((c) => c.factId === 'high_priority')!;
      const probableFailureNode = highPriorityNode.children.find(
        (c) => c.factId === 'probable_failure'
      )!;
      const vibrationNode = probableFailureNode.children.find(
        (c) => c.factId === 'abnormal_vibration'
      )!;

      expect(vibrationNode).toBeDefined();
      // In pure backward chaining, abnormal_vibration had to be proven via R4
      expect(vibrationNode.expandedViaRuleId).toBe('R4');
      expect(vibrationNode.children).toHaveLength(1);

      // Level 4 leaf is abnormal_noise [initial_fact]
      const noiseLeaf = vibrationNode.children[0];
      expect(noiseLeaf.factId).toBe('abnormal_noise');
      expect(noiseLeaf.status).toBe('initial_fact');
      expect(noiseLeaf.children).toHaveLength(0);
    });

    it('verifies Sub-Goal tree properly renders negative proof state for cooling_failure', () => {
      const output = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS, // normal_pressure is ON, low_pressure is OFF
        targetGoalId: 'cooling_failure',
        strategy: 'mixed',
      });

      const tree = output.result.subGoalTree!;
      expect(tree).toBeDefined();
      expect(tree.factId).toBe('cooling_failure');
      expect(tree.status).toBe('unproven');
    });
  });
});
