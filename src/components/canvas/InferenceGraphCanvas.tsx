'use client';

import React, { useMemo, useCallback } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  useReactFlow,
  Node,
  Edge,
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

  return (
    <div className="relative w-full h-full min-h-0 flex-1 overflow-hidden select-none bg-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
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

      {/* Space-Based Architectural Controls Bar */}
      <div className="absolute top-4 right-4 z-10 flex items-center border border-hairline bg-canvas divide-x divide-hairline">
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

      {/* Space-Based Matte Legend (Bottom Left) */}
      <div className="absolute bottom-4 left-4 z-10 p-3 border border-hairline bg-canvas font-mono text-[10px] space-y-1.5 max-w-xs pointer-events-auto">
        <div className="text-muted tracking-wider uppercase font-semibold text-[9px] mb-1">
          {t.legendTitle}
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
          <div className="flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-none shrink-0" />
            <span className="text-secondary truncate">{t.legendInitial}</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 bg-sky-500 rounded-none shrink-0" />
            <span className="text-secondary truncate">{t.legendPhase1}</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 bg-amber-500 rounded-none shrink-0" />
            <span className="text-secondary truncate">{t.legendPhase2}</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 bg-red-500 rounded-none shrink-0" />
            <span className="text-secondary truncate">{t.legendBlocked}</span>
          </div>
          <div className="flex items-center space-x-1.5 col-span-2 pt-0.5 border-t border-hairline/60">
            <span className="text-secondary font-bold mr-1">∧</span>
            <span className="text-muted truncate">{t.andLogicGate}</span>
          </div>
        </div>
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
