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
import { executeInference, runMixedChaining } from '@/lib/engine/inference-engine';
import { deriveOperationalVerdict } from '@/lib/engine/decision-summary';
import { buildGraphElements, FactNodeData, RuleNodeData } from '@/lib/engine/graph-layout';
import { TopControlHeader } from '@/components/layout/TopControlHeader';
import { AnalyticalInspector } from '@/components/inspector/AnalyticalInspector';
import { TelemetrySidebar } from '@/components/sidebar/TelemetrySidebar';
import { SubGoalTreeView } from '@/components/canvas/SubGoalTreeView';
import { RuleBuilderModal } from '@/components/sidebar/RuleBuilderModal';
import { FactNode } from '@/components/canvas/FactNode';
import { RuleNode } from '@/components/canvas/RuleNode';
import { ReactFlowProvider } from '@xyflow/react';

describe('UI Clarity & Operational Decision Improvements', () => {
  describe('1. Operational Verdict Translation (deriveOperationalVerdict)', () => {
    it('returns actionable dispatch headline when priority_intervention is proven', () => {
      const verdict = deriveOperationalVerdict({
        targetGoalId: 'priority_intervention',
        facts: DEFAULT_FACTS,
        strategy: 'mixed',
        isGoalProven: true,
        isEvaluating: false,
        workingFactIds: [...DEFAULT_INITIAL_FACT_IDS, 'priority_intervention'],
      });

      expect(verdict.tone).toBe('proven');
      expect(verdict.headline).toContain('Dispatch Maintenance Technician');
      expect(verdict.strategyDirection).toContain('Forward Sensors');
      expect(verdict.strategyDirection).toContain('Backward Goal');
    });

    it('distinguishes resource bottleneck hold when high_priority is proven without a technician', () => {
      const bottleneck = SCENARIO_PRESETS.find((p) => p.id === 'resource_bottleneck')!;
      const result = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        bottleneck.initialFactIds,
        bottleneck.targetGoalId
      );

      const verdict = deriveOperationalVerdict({
        targetGoalId: bottleneck.targetGoalId,
        facts: DEFAULT_FACTS,
        strategy: 'mixed',
        isGoalProven: result.success,
        isEvaluating: false,
        workingFactIds: result.finalWorkingMemory,
      });

      expect(verdict.tone).toBe('hold');
      expect(verdict.headline).toContain('No Technician Available');
    });

    it('clearly explains cooling_failure negative proof vs cooling emergency', () => {
      const audit = SCENARIO_PRESETS.find((p) => p.id === 'cooling_audit')!;
      const auditResult = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        audit.initialFactIds,
        audit.targetGoalId
      );
      const clearedVerdict = deriveOperationalVerdict({
        targetGoalId: 'cooling_failure',
        facts: DEFAULT_FACTS,
        strategy: 'mixed',
        isGoalProven: auditResult.success,
        isEvaluating: false,
        workingFactIds: auditResult.finalWorkingMemory,
      });
      expect(clearedVerdict.tone).toBe('unproven');
      expect(clearedVerdict.headline).toContain('Pressure Normal');

      const emergency = SCENARIO_PRESETS.find((p) => p.id === 'cooling_emergency')!;
      const emergencyResult = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        emergency.initialFactIds,
        emergency.targetGoalId
      );
      const alertVerdict = deriveOperationalVerdict({
        targetGoalId: 'cooling_failure',
        facts: DEFAULT_FACTS,
        strategy: 'mixed',
        isGoalProven: emergencyResult.success,
        isEvaluating: false,
        workingFactIds: emergencyResult.finalWorkingMemory,
      });
      expect(alertVerdict.tone).toBe('proven');
      expect(alertVerdict.headline).toContain('Cooling Loop Failure');
    });

    it('reports evaluating state and phase hint mid-playback', () => {
      const mixed = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        DEFAULT_TARGET_GOAL_ID
      );
      const verdict = deriveOperationalVerdict({
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        facts: DEFAULT_FACTS,
        strategy: 'mixed',
        isGoalProven: false,
        isEvaluating: true,
        workingFactIds: mixed.steps[0].workingFactsSnapshot,
        currentStep: mixed.steps[0],
      });

      expect(verdict.tone).toBe('evaluating');
      expect(verdict.activePhaseHint).toContain('Phase 1');
    });
  });

  describe('2. Readable Graph Layout, Rule Formulas & Target/Mutex Annotations', () => {
    it('places nodes without column overlap and populates target goal, mutex, and rule formula hints', () => {
      const mixed = runMixedChaining(
        DEFAULT_FACTS,
        DEFAULT_RULES,
        DEFAULT_INITIAL_FACT_IDS,
        'cooling_failure'
      );

      const { nodes } = buildGraphElements({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: 'cooling_failure',
        currentStep: mixed.steps[mixed.steps.length - 1],
        currentStepIndex: mixed.steps.length - 1,
        allSteps: mixed.steps,
      });

      // Verify no two nodes in the same X column overlap vertically
      const byX = new Map<number, number[]>();
      for (const node of nodes) {
        const ys = byX.get(node.position.x) ?? [];
        ys.push(node.position.y);
        byX.set(node.position.x, ys);
      }
      for (const ys of byX.values()) {
        ys.sort((a, b) => a - b);
        for (let i = 1; i < ys.length; i++) {
          expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(100);
        }
      }

      // Target goal annotation matches cooling_failure
      const coolingNode = nodes.find((n) => n.id === 'fact-cooling_failure')!;
      const priorityNode = nodes.find((n) => n.id === 'fact-priority_intervention')!;
      expect((coolingNode.data as FactNodeData).isTargetGoal).toBe(true);
      expect((priorityNode.data as FactNodeData).isTargetGoal).toBe(false);

      // Normal pressure shows mutual exclusion target
      const normalPressureNode = nodes.find((n) => n.id === 'fact-normal_pressure')!;
      expect((normalPressureNode.data as FactNodeData).mutexLabels).toContain('Low Pressure');

      // Rule nodes include compact premise formulas
      const r1Node = nodes.find((n) => n.id === 'rule-R1')!;
      expect((r1Node.data as RuleNodeData).premisesSummary).toBe(
        'High Temperature ∧ Abnormal Vibration'
      );
    });
  });

  describe('3. Replay/Play Control Labels & Analytical Inspector Clarity', () => {
    it('shows Replay when at final step, Play mid-trace, and Pause while playing', () => {
      const baseProps = {
        theme: 'dark' as const,
        onThemeToggle: () => {},
        strategy: 'mixed' as const,
        onStrategyChange: () => {},
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        onTargetGoalChange: () => {},
        goals: DEFAULT_FACTS.filter((f) => f.category === 'goal'),
        isGoalProven: true,
        isEvaluating: false,
        totalSteps: 10,
        onPlayPause: () => {},
        onStepToStart: () => {},
        onStepBackward: () => {},
        onStepForward: () => {},
        onStepToEnd: () => {},
        onOpenRuleBuilder: () => {},
      };

      const atEndHtml = renderToStaticMarkup(
        React.createElement(TopControlHeader, {
          ...baseProps,
          currentStepIndex: 9,
          isPlaying: false,
        })
      );
      expect(atEndHtml).toContain('Replay');

      const midTraceHtml = renderToStaticMarkup(
        React.createElement(TopControlHeader, {
          ...baseProps,
          currentStepIndex: 3,
          isPlaying: false,
        })
      );
      expect(midTraceHtml).toContain('Play');

      const playingHtml = renderToStaticMarkup(
        React.createElement(TopControlHeader, {
          ...baseProps,
          currentStepIndex: 3,
          isPlaying: true,
        })
      );
      expect(playingHtml).toContain('Pause');
    });

    it('renders descriptive inspector tabs and operational verdict summary', () => {
      const output = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        strategy: 'mixed',
      });

      const html = renderToStaticMarkup(
        React.createElement(AnalyticalInspector, {
          strategy: 'mixed',
          targetGoalId: DEFAULT_TARGET_GOAL_ID,
          facts: DEFAULT_FACTS,
          rules: DEFAULT_RULES,
          currentStepIndex: output.result.steps.length - 1,
          onSelectStep: () => {},
          inferenceResult: output.result,
          comparison: output.comparison,
          epistemic: output.epistemic,
        })
      );

      expect(html).toContain('Trace &amp; Proof');
      expect(html).toContain('Strategy Compare');
      expect(html).toContain('AI Limits');
      expect(html).toContain('Action: Dispatch Maintenance Technician');
    });
  });

  describe('4. Semantic Concept Colors (Facts vs Rules vs Proven Goals)', () => {
    it('distinguishes Facts (sky), Rules (violet), and Proven/Goal outcomes (emerald) across views', () => {
      const output = executeInference({
        facts: DEFAULT_FACTS,
        rules: DEFAULT_RULES,
        initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        targetGoalId: DEFAULT_TARGET_GOAL_ID,
        strategy: 'mixed',
      });
      const finalStep = output.result.steps[output.result.steps.length - 1];

      // Header uses emerald for PROVEN verdict and target Goal cue
      const headerHtml = renderToStaticMarkup(
        React.createElement(TopControlHeader, {
          theme: 'dark',
          onThemeToggle: () => {},
          strategy: 'mixed',
          onStrategyChange: () => {},
          targetGoalId: DEFAULT_TARGET_GOAL_ID,
          onTargetGoalChange: () => {},
          goals: DEFAULT_FACTS.filter((f) => f.category === 'goal'),
          isGoalProven: true,
          isEvaluating: false,
          currentStepIndex: output.result.steps.length - 1,
          totalSteps: output.result.steps.length,
          isPlaying: false,
          onPlayPause: () => {},
          onStepToStart: () => {},
          onStepBackward: () => {},
          onStepForward: () => {},
          onStepToEnd: () => {},
          onOpenRuleBuilder: () => {},
        })
      );
      expect(headerHtml).toContain('bg-emerald-500');
      expect(headerHtml).toContain('text-violet-600');

      // Sidebar differentiates Facts (sky) vs Rules (violet)
      const sidebarHtml = renderToStaticMarkup(
        React.createElement(TelemetrySidebar, {
          strategy: 'mixed',
          activePresetId: 'nominal',
          onSelectPreset: () => {},
          facts: DEFAULT_FACTS,
          rules: DEFAULT_RULES,
          activeFactIds: DEFAULT_INITIAL_FACT_IDS,
          onToggleFact: () => {},
          onSetPressureState: () => {},
          currentStep: finalStep,
          initialFactIds: DEFAULT_INITIAL_FACT_IDS,
        })
      );
      expect(sidebarHtml).toContain('bg-sky-500');
      expect(sidebarHtml).toContain('bg-violet-500');

      // Graph FactNode and RuleNode render distinct concept palettes
      const factNodeHtml = renderToStaticMarkup(
        React.createElement(
          ReactFlowProvider,
          null,
          React.createElement(FactNode, {
            data: {
              fact: DEFAULT_FACTS[0],
              status: 'initial_proven',
              isActive: false,
              hasTargetHandle: false,
              hasSourceHandle: true,
              isTargetGoal: false,
            },
          })
        )
      );
      expect(factNodeHtml).toContain('border-sky-500');

      const ruleNodeHtml = renderToStaticMarkup(
        React.createElement(
          ReactFlowProvider,
          null,
          React.createElement(RuleNode, {
            data: {
              rule: DEFAULT_RULES[0],
              status: 'fired_phase2',
              isActive: false,
            },
          })
        )
      );
      expect(ruleNodeHtml).toContain('border-violet-500');

      // Sub-Goal Tree renders violet rule junctions and emerald proven goals
      const treeHtml = renderToStaticMarkup(
        React.createElement(SubGoalTreeView, {
          currentTree: output.result.subGoalTree,
          mixedTree: output.comparison.mixed.subGoalTree,
          backwardTree: output.comparison.backward.subGoalTree,
          facts: DEFAULT_FACTS,
          rules: DEFAULT_RULES,
          targetGoalId: DEFAULT_TARGET_GOAL_ID,
          currentStep: finalStep,
          strategy: 'mixed',
        })
      );
      expect(treeHtml).toContain('bg-violet-500/10');
      expect(treeHtml).toContain('border-emerald-500');

      // Knowledge Base Builder renders violet Rules and sky Facts cues
      const modalHtml = renderToStaticMarkup(
        React.createElement(RuleBuilderModal, {
          isOpen: true,
          onClose: () => {},
          facts: DEFAULT_FACTS,
          rules: DEFAULT_RULES,
          onAddRule: () => {},
          onDeleteRule: () => {},
          onAddFact: () => {},
          onDeleteFact: () => {},
          onResetDefaults: () => {},
        })
      );
      expect(modalHtml).toContain('bg-violet-500');
      expect(modalHtml).toContain('bg-sky-500');
    });
  });
});
