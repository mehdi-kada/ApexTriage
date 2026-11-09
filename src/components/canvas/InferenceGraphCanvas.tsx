'use client';

import React, { useMemo, useCallback } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  useReactFlow,
  Node,
} from '@xyflow/react';
import { FactDefinition, RuleDefinition, ReasoningStep, Language } from '@/lib/engine/types';
import { DICTIONARY } from '@/lib/i18n';
import { buildGraphElements } from '@/lib/engine/graph-layout';
import { FactNode } from './FactNode';
import { RuleNode } from './RuleNode';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

export interface InferenceGraphCanvasProps {
  facts: FactDefinition[];
  rules: RuleDefinition[];
  initialFactIds: string[];
  targetGoalId: string;
  currentStep: ReasoningStep | undefined;
  currentStepIndex: number;
  allSteps: ReasoningStep[];
  language: Language;
  theme?: 'dark' | 'light';
  onToggleFact?: (factId: string) => void;
}

const nodeTypes = {
  factNode: FactNode,
  ruleNode: RuleNode,
};

function InnerGraphCanvas({
  facts,
  rules,
  initialFactIds,
  targetGoalId,
  currentStep,
  currentStepIndex,
  allSteps,
  language,
  onToggleFact,
}: InferenceGraphCanvasProps) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const t = DICTIONARY[language].canvas;

  // Compute graph elements dynamically
  const { nodes, edges } = useMemo(() => {
    return buildGraphElements({
      facts,
      rules,
      initialFactIds,
      targetGoalId,
      currentStep,
      currentStepIndex,
      allSteps,
      language,
    });
  }, [
    facts,
    rules,
    initialFactIds,
    targetGoalId,
    currentStep,
    currentStepIndex,
    allSteps,
    language,
  ]);

  const handleFitView = useCallback(() => {
    fitView({ padding: 0.15, duration: 300 });
  }, [fitView]);

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (!onToggleFact || node.type !== 'factNode') return;
      const data = node.data as { fact?: FactDefinition; hasTargetHandle?: boolean };
      // Allow clicking any base/input fact node directly on the graph to toggle it
      if (data.fact && !data.hasTargetHandle) {
        onToggleFact(data.fact.id);
      }
    },
    [onToggleFact]
  );

  return (
    <div className="relative w-full h-full min-h-0 flex-1 overflow-hidden select-none bg-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={handleNodeClick}
        fitView
        minZoom={0.2}
        maxZoom={1.8}
        defaultEdgeOptions={{
          type: 'smoothstep',
        }}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1}
          color="var(--border-hairline)"
        />
      </ReactFlow>

      {/* Zoom & Fit Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center border border-hairline bg-canvas divide-x divide-hairline">
        <button
          type="button"
          onClick={() => zoomIn({ duration: 200 })}
          title={t.zoomIn}
          aria-label={t.zoomIn}
          className="p-1.5 text-muted hover:text-primary transition-colors"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => zoomOut({ duration: 200 })}
          title={t.zoomOut}
          aria-label={t.zoomOut}
          className="p-1.5 text-muted hover:text-primary transition-colors"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleFitView}
          title={t.fitView}
          aria-label={t.fitView}
          className="p-1.5 text-muted hover:text-primary transition-colors"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Compact Single-Row Legend Bar */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border border-hairline bg-canvas/95 text-[11px] pointer-events-auto">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-emerald-500 inline-block" />
            <span className="text-secondary">Active / Proven</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-sky-500 inline-block" />
            <span className="text-secondary">Phase 1 (Forward)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-amber-500 inline-block" />
            <span className="text-secondary">Checking</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-red-500 inline-block" />
            <span className="text-secondary">Missing / Blocked</span>
          </div>
        </div>
        <span className="text-[10px] text-muted hidden sm:inline">
          Click any left-column input node to toggle it
        </span>
      </div>
    </div>
  );
}

export const InferenceGraphCanvas: React.FC<InferenceGraphCanvasProps> = (props) => {
  return (
    <ReactFlowProvider>
      <InnerGraphCanvas {...props} />
    </ReactFlowProvider>
  );
};
