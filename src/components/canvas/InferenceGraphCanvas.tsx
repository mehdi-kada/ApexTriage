'use client';

import React, { useMemo, useCallback, useEffect, useRef, useState } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  useReactFlow,
  Node,
  NodeChange,
} from '@xyflow/react';
import { FactDefinition, RuleDefinition, ReasoningStep } from '@/lib/engine/types';
import { buildGraphElements } from '@/lib/engine/graph-layout';
import { FactNode } from './FactNode';
import { RuleNode } from './RuleNode';
import { ZoomIn, ZoomOut, Maximize2, RotateCcw } from 'lucide-react';

export interface InferenceGraphCanvasProps {
  facts: FactDefinition[];
  rules: RuleDefinition[];
  initialFactIds: string[];
  targetGoalId: string;
  currentStep: ReasoningStep | undefined;
  currentStepIndex: number;
  allSteps: ReasoningStep[];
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
  onToggleFact,
}: InferenceGraphCanvasProps) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const containerRef = useRef<HTMLDivElement>(null);
  const [nodePositions, setNodePositions] = useState<
    Record<string, { x: number; y: number }>
  >({});

  // Compute graph elements dynamically
  const rawGraph = useMemo(() => {
    return buildGraphElements({
      facts,
      rules,
      initialFactIds,
      targetGoalId,
      currentStep,
      currentStepIndex,
      allSteps,
    });
  }, [
    facts,
    rules,
    initialFactIds,
    targetGoalId,
    currentStep,
    currentStepIndex,
    allSteps,
  ]);

  // Preserve dragged node positions across step scrubbing and fact toggles
  const nodes = useMemo(() => {
    if (Object.keys(nodePositions).length === 0) return rawGraph.nodes;
    return rawGraph.nodes.map((node) => {
      const override = nodePositions[node.id];
      return override ? { ...node, position: override } : node;
    });
  }, [rawGraph.nodes, nodePositions]);

  const edges = rawGraph.edges;
  const hasCustomPositions = Object.keys(nodePositions).length > 0;

  const handleNodesChange = useCallback((changes: NodeChange[]) => {
    setNodePositions((prev) => {
      let next: Record<string, { x: number; y: number }> | null = null;
      for (const change of changes) {
        if (change.type === 'position' && change.position) {
          if (!next) next = { ...prev };
          next[change.id] = change.position;
        }
      }
      return next ?? prev;
    });
  }, []);

  const handleResetLayout = useCallback(() => {
    setNodePositions({});
    requestAnimationFrame(() => {
      fitView({ padding: 0.05, duration: 280 });
    });
  }, [fitView]);

  const handleFitView = useCallback(() => {
    fitView({ padding: 0.05, duration: 280 });
  }, [fitView]);

  // Refit view cleanly when sidebars toggle or topology size changes
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.05, duration: 220 });
    }, 60);
    return () => clearTimeout(timer);
  }, [facts.length, rules.length, fitView]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let rafId: number | null = null;
    const observer = new ResizeObserver(() => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        fitView({ padding: 0.05, duration: 200 });
      });
    });
    observer.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [fitView]);

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (!onToggleFact || node.type !== 'factNode') return;
      const data = node.data as { fact?: FactDefinition; hasTargetHandle?: boolean };
      if (data.fact && !data.hasTargetHandle) {
        onToggleFact(data.fact.id);
      }
    },
    [onToggleFact]
  );

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-0 flex-1 overflow-hidden select-none bg-canvas"
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        nodesDraggable={true}
        onNodesChange={handleNodesChange}
        onNodeClick={handleNodeClick}
        fitView
        fitViewOptions={{ padding: 0.05 }}
        minZoom={0.2}
        maxZoom={1.8}
        defaultEdgeOptions={{
          type: 'default',
        }}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={28}
          size={1}
          color="var(--border-strong)"
        />
      </ReactFlow>

      {/* Floating Pill Zoom & Fit Controls */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        {hasCustomPositions && (
          <button
            type="button"
            onClick={handleResetLayout}
            title="Reset node positions"
            aria-label="Reset node positions"
            className="h-10 px-3.5 rounded-full bg-elevated/90 backdrop-blur-md shadow-md flex items-center gap-1.5 text-xs font-medium text-secondary hover:text-primary hover:bg-surface-hover transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset layout</span>
          </button>
        )}
        <div className="flex items-center rounded-full bg-elevated/90 backdrop-blur-md shadow-md p-1 gap-0.5">
          <button
            type="button"
            onClick={() => zoomIn({ duration: 200 })}
            title="Zoom in"
            aria-label="Zoom in"
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-primary hover:bg-surface-hover transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => zoomOut({ duration: 200 })}
            title="Zoom out"
            aria-label="Zoom out"
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-primary hover:bg-surface-hover transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleFitView}
            title="Fit view"
            aria-label="Fit view"
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-primary hover:bg-surface-hover transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Floating Borderless Legend */}
      <div className="absolute bottom-4 left-5 right-5 z-10 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="flex flex-wrap items-center gap-4 rounded-full bg-elevated/90 backdrop-blur-md shadow-md px-4 py-2 text-xs pointer-events-auto">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sky-500 inline-block" />
            <span className="text-secondary">Fact / Phase 1</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-violet-500 inline-block" />
            <span className="text-secondary">Rule Fired</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            <span className="text-secondary">Proven</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
            <span className="text-secondary">Checking</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
            <span className="text-secondary">Missing / Blocked</span>
          </div>
        </div>
        <span className="text-[11px] text-muted hidden sm:inline px-2">
          Drag nodes to arrange · Click input nodes to toggle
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
