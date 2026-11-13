import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  DEFAULT_FACTS,
  DEFAULT_RULES,
  DEFAULT_INITIAL_FACT_IDS,
  DEFAULT_TARGET_GOAL_ID,
  SCENARIO_PRESETS,
} from '@/lib/engine/knowledge-base';
import {
  runForwardChaining,
  runMixedChaining,
  compareStrategies,
  executeInference,
} from '@/lib/engine/inference-engine';
import {
  deriveFactStatus,
  deriveRuleStatus,
  deriveEdgeStyle,
  buildGraphElements,
} from '@/lib/engine/graph-layout';
import { TelemetrySidebar } from '@/components/sidebar/TelemetrySidebar';
import {
  SubGoalTreeView,
  buildSubGoalTreeCaption,
} from '@/components/canvas/SubGoalTreeView';
import {
  AnalyticalInspector,
  buildBenchmarkSynthesis,
} from '@/components/inspector/AnalyticalInspector';

describe('Bug Verification & Regression Fixes', () => {
  describe('Bug 1: Pure Forward mode deduced facts are not marked Missing/blocked', () => {
    it('clears deduced conclusions from failedFacts and derives emerald proven/edge states on nominal forward run', () => {
      const forward = runForwardChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        DEFAULT_TARGET_GOAL_ID,
        false
      );

      expect(forward.success).toBe(true);
      const deducedIds = [
        'abnormal_vibration',
        'probable_failure',
        'high_priority',
        'priority_intervention',
      ];

      for (const id of deducedIds) {
        expect(forward.failedFacts).not.toContain(id);
      }

      const finalStepIndex = forward.steps.length - 1;
      const finalStep = forward.steps[finalStepIndex];
      for (const id of deducedIds) {
        expect(finalStep.failedFactsSnapshot).not.toContain(id);
        const derived = deriveFactStatus(
          id,
          DEFAULT_INITIAL_FACT_IDS,
          finalStep,
          finalStepIndex,
          forward.steps,
          DEFAULT_TARGET_GOAL_ID
        );
        expect(derived.status).toBe('deduced_forward');
      }

      // Edges on the proven R4 -> R1 -> R2 -> R3 chain must all be emerald, never crimson dashed
      const { nodes, edges } = buildGraphElements({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        currentStep: finalStep,
        currentStepIndex: finalStepIndex,
        allSteps: forward.steps,
        language: 'en',
      });

      const provenNodeIds = ['R4', 'R1', 'R2', 'R3'];
      for (const ruleId of provenNodeIds) {
        const ruleNode = nodes.find((n) => n.id === `rule-${ruleId}`)!;
        expect((ruleNode.data as { status: string }).status).toBe('fired_phase2');
      }

      const emeraldEdgeIds = [
        'edge-abnormal_noise-R4',
        'edge-R4-abnormal_vibration',
        'edge-abnormal_vibration-R1',
        'edge-R1-probable_failure',
        'edge-probable_failure-R2',
      ];
      for (const edgeId of emeraldEdgeIds) {
        const edge = edges.find((e) => e.id === edgeId)!;
        expect(edge).toBeDefined();
        expect(edge.style?.stroke).toBe('#10b981');
        expect(edge.style?.strokeDasharray).toBeUndefined();
      }

      // Active edges on the final R3 firing step are amber (never crimson dashed)
      const activeEdgeIds = [
        'edge-R2-high_priority',
        'edge-high_priority-R3',
        'edge-R3-priority_intervention',
      ];
      for (const edgeId of activeEdgeIds) {
        const edge = edges.find((e) => e.id === edgeId)!;
        expect(edge).toBeDefined();
        expect(edge.style?.stroke).toBe('#f59e0b');
        expect(edge.style?.strokeDasharray).toBeUndefined();
      }
    });

    it('never marks a fact in workingFactsSnapshot as blocked even if failedFactsSnapshot includes it', () => {
      const forward = runForwardChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        DEFAULT_TARGET_GOAL_ID,
        false
      );
      const finalStep = {
        ...forward.steps[forward.steps.length - 1],
        failedFactsSnapshot: ['abnormal_vibration'],
      };

      const derived = deriveFactStatus(
        'abnormal_vibration',
        DEFAULT_INITIAL_FACT_IDS,
        finalStep,
        forward.steps.length - 1,
        forward.steps,
        DEFAULT_TARGET_GOAL_ID
      );
      expect(derived.status).toBe('deduced_forward');
    });
  });

  describe('Bug 2: Pure Forward mode does not label deductions as Phase 1 / (P1)', () => {
    it('distinguishes Pure Forward deduced_forward from Mixed deduced_phase1 in graph-layout', () => {
      const forward = runForwardChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        DEFAULT_TARGET_GOAL_ID,
        false
      );
      const mixed = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        DEFAULT_TARGET_GOAL_ID
      );

      const fwdFinalIdx = forward.steps.length - 1;
      const fwdStatus = deriveFactStatus(
        'abnormal_vibration',
        DEFAULT_INITIAL_FACT_IDS,
        forward.steps[fwdFinalIdx],
        fwdFinalIdx,
        forward.steps,
        DEFAULT_TARGET_GOAL_ID
      );
      expect(fwdStatus.status).toBe('deduced_forward');

      const mixedFinalIdx = mixed.steps.length - 1;
      const mixedStatus = deriveFactStatus(
        'abnormal_vibration',
        DEFAULT_INITIAL_FACT_IDS,
        mixed.steps[mixedFinalIdx],
        mixedFinalIdx,
        mixed.steps,
        DEFAULT_TARGET_GOAL_ID
      );
      expect(mixedStatus.status).toBe('deduced_phase1');

      // Edge style for deduced_forward -> fired_phase2 must be emerald
      const edgeStyle = deriveEdgeStyle('deduced_forward', 'fired_phase2', false, false);
      expect(edgeStyle.stroke).toBe('#10b981');
    });

    it('renders TelemetrySidebar without (P1)/(P2) tags in forward/backward modes, while preserving them in mixed mode', () => {
      const forward = runForwardChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        DEFAULT_TARGET_GOAL_ID,
        false
      );
      const fwdHtml = renderToStaticMarkup(
        React.createElement(TelemetrySidebar, {
          language: 'en',
          strategy: 'forward',
          activePresetId: 'nominal',
          onSelectPreset: () => {},
          facts: DEFAULT_FACTS,
          rules: DEFAULT_RULES,
          activeFactIds: DEFAULT_INITIAL_FACT_IDS,
          onToggleFact: () => {},
          onSetPressureState: () => {},
          currentStep: forward.steps[forward.steps.length - 1],
          initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        })
      );
      expect(fwdHtml).toContain('via R4');
      expect(fwdHtml).not.toContain('(P1)');
      expect(fwdHtml).not.toContain('(P2)');

      const mixed = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        DEFAULT_TARGET_GOAL_ID
      );
      const mixedHtml = renderToStaticMarkup(
        React.createElement(TelemetrySidebar, {
          language: 'en',
          strategy: 'mixed',
          activePresetId: 'nominal',
          onSelectPreset: () => {},
          facts: DEFAULT_FACTS,
          rules: DEFAULT_RULES,
          activeFactIds: DEFAULT_INITIAL_FACT_IDS,
          onToggleFact: () => {},
          onSetPressureState: () => {},
          currentStep: mixed.steps[mixed.steps.length - 1],
          initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        })
      );
      expect(mixedHtml).toContain('via R4 (P1)');
      expect(mixedHtml).toContain('via R1 (P2)');
    });

    it('renders AnalyticalInspector step working memory badges without · P1 in forward mode', () => {
      const forwardOut = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        strategy: 'forward',
      });

      const fwdHtml = renderToStaticMarkup(
        React.createElement(AnalyticalInspector, {
          language: 'en',
          strategy: 'forward',
          targetGoalId: DEFAULT_TARGET_GOAL_ID,
          facts: DEFAULT_FACTS,
          rules: DEFAULT_RULES,
          currentStepIndex: forwardOut.result.steps.length - 1,
          onSelectStep: () => {},
          inferenceResult: forwardOut.result,
          comparison: forwardOut.comparison,
          epistemic: forwardOut.epistemic,
        })
      );
      expect(fwdHtml).not.toContain('· P1');
      expect(fwdHtml).not.toContain('· P2');

      const mixedOut = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        strategy: 'mixed',
      });
      const mixedHtml = renderToStaticMarkup(
        React.createElement(AnalyticalInspector, {
          language: 'en',
          strategy: 'mixed',
          targetGoalId: DEFAULT_TARGET_GOAL_ID,
          facts: DEFAULT_FACTS,
          rules: DEFAULT_RULES,
          currentStepIndex: mixedOut.result.steps.length - 1,
          onSelectStep: () => {},
          inferenceResult: mixedOut.result,
          comparison: mixedOut.comparison,
          epistemic: mixedOut.epistemic,
        })
      );
      expect(mixedHtml).toContain('· P1');
      expect(mixedHtml).toContain('· P2');
    });
  });

  describe('Bug 3: Compare tab truthfully explains Mixed vs Forward vs Backward across scenarios', () => {
    it('explains why Mixed wins on nominal baseline (Depth 3 vs 4, 4 vs 8 rule checks) without false off-goal deduction claims', () => {
      const comparison = compareStrategies(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        DEFAULT_TARGET_GOAL_ID
      );

      const text = buildBenchmarkSynthesis(comparison, 'Priority Intervention');
      expect(text).toContain('Depth 3');
      expect(text).toContain('Depth 4');
      expect(text).toContain('4 rule checks');
      expect(text).toContain('evaluates 8 rules');
      expect(text).toContain('0 extra facts');
      expect(text).not.toContain('clutters working memory with off-goal deductions');
    });

    it('highlights Forward off-goal deductions when targetGoal is cooling_failure (cooling_audit)', () => {
      const coolingAudit = SCENARIO_PRESETS.find((p) => p.id === 'cooling_audit')!;
      const comparison = compareStrategies(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        coolingAudit.initialFactIds,
        coolingAudit.targetGoalId
      );

      const text = buildBenchmarkSynthesis(comparison, 'Cooling Failure');
      expect(text).toContain('4 off-goal deduction(s)');
      expect(text).toContain('10 rules');
      expect(text).toContain('0 off-goal deductions');
    });

    it('accurately reports equal depth on cooling_emergency without claiming depth reduction from 4 to 3', () => {
      const coolingEmergency = SCENARIO_PRESETS.find((p) => p.id === 'cooling_emergency')!;
      const comparison = compareStrategies(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        coolingEmergency.initialFactIds,
        coolingEmergency.targetGoalId
      );

      const text = buildBenchmarkSynthesis(comparison, 'Cooling Failure');
      expect(text).toContain('Depth 1');
      expect(text).not.toContain('Depth 3');
      expect(text).not.toContain('Depth 4');
    });
  });

  describe('Bug 4: Dynamic Sub-Goal Tree caption and non-overhanging connectors', () => {
    it('generates accurate dynamic captions for Priority Intervention vs Cooling Failure', () => {
      const priorityComp = compareStrategies(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        'priority_intervention'
      );

      const mixedPriorityCaption = buildSubGoalTreeCaption({
        treeMode: 'mixed',
        mixedTree: priorityComp.mixed.subGoalTree,
        backwardTree: priorityComp.backward.subGoalTree,
        targetGoalId: 'priority_intervention',
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        language: 'en',
      });
      expect(mixedPriorityCaption).toContain('Abnormal Vibration');
      expect(mixedPriorityCaption).toContain('R4');
      expect(mixedPriorityCaption).toContain('Depth 3 instead of 4');

      const backwardPriorityCaption = buildSubGoalTreeCaption({
        treeMode: 'backward',
        mixedTree: priorityComp.mixed.subGoalTree,
        backwardTree: priorityComp.backward.subGoalTree,
        targetGoalId: 'priority_intervention',
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        language: 'en',
      });
      expect(backwardPriorityCaption).toContain('R4');
      expect(backwardPriorityCaption).toContain('Depth 4');

      // Switch to Cooling Failure (cooling_emergency -> Depth 1 in both)
      const coolingEmergency = SCENARIO_PRESETS.find((p) => p.id === 'cooling_emergency')!;
      const coolingComp = compareStrategies(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        coolingEmergency.initialFactIds,
        'cooling_failure'
      );

      const coolingCaption = buildSubGoalTreeCaption({
        treeMode: 'mixed',
        mixedTree: coolingComp.mixed.subGoalTree,
        backwardTree: coolingComp.backward.subGoalTree,
        targetGoalId: 'cooling_failure',
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        language: 'en',
      });
      expect(coolingCaption).toContain('Cooling Failure');
      expect(coolingCaption).toContain('Depth 1');
      expect(coolingCaption).not.toContain('Depth 3');
      expect(coolingCaption).not.toContain('Depth 4');
      expect(coolingCaption).not.toContain('Abnormal Vibration');
      expect(coolingCaption).not.toContain('Abnormal vibration');
    });

    it('renders SubGoalTreeView with dynamic Cooling Failure caption and inward child connectors without full-width overhang', () => {
      const coolingEmergency = SCENARIO_PRESETS.find((p) => p.id === 'cooling_emergency')!;
      const coolingComp = compareStrategies(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        coolingEmergency.initialFactIds,
        'cooling_failure'
      );

      const html = renderToStaticMarkup(
        React.createElement(SubGoalTreeView, {
          currentTree: coolingComp.mixed.subGoalTree,
          mixedTree: coolingComp.mixed.subGoalTree,
          backwardTree: coolingComp.backward.subGoalTree,
          facts: DEFAULT_FACTS,
          rules: DEFAULT_RULES,
          targetGoalId: 'cooling_failure',
          language: 'en',
          strategy: 'mixed',
        })
      );

      expect(html).toContain('Mixed (Depth 1)');
      expect(html).toContain('Backward (Depth 1)');
      expect(html).not.toContain('Depth 3 instead of 4');
      expect(html).not.toContain('Abnormal vibration');
      // Inward half-connectors instead of full left-0 right-0 overhanging bar
      expect(html).toContain('left-1/2 right-0');
      expect(html).toContain('left-0 right-1/2');
      expect(html).not.toContain('absolute top-0 left-0 right-0 h-[1px]');
    });
  });
});
