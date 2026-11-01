'use client';

import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { FactNodeData } from '@/lib/engine/graph-layout';

const CATEGORY_LABELS: Record<string, string> = {
  observation: 'OBSERVATION',
  context: 'CONTEXT',
  resource: 'RESOURCE',
  intermediate: 'INTERMEDIATE',
  goal: 'GOAL',
};

export const FactNode = memo(({ data }: { data: FactNodeData }) => {
  const { fact, status, isActive, language = 'en', hasTargetHandle, hasSourceHandle } = data;

  // Determine styling classes based on state
  let borderClass = 'border-hairline';
  let bgClass = 'bg-canvas';
  let indicatorColor = 'bg-zinc-600';
  let statusText = 'INACTIVE';

  switch (status) {
    case 'initial_proven':
      borderClass = 'border-emerald-500/80';
      bgClass = 'bg-zinc-950/80';
      indicatorColor = 'bg-emerald-500';
      statusText = 'INITIAL FACT';
      break;
    case 'deduced_phase1':
      borderClass = 'border-sky-500/80';
      bgClass = 'bg-zinc-950/80';
      indicatorColor = 'bg-sky-500';
      statusText = 'P1 · FWD';
      break;
    case 'proven_backward':
      borderClass = 'border-emerald-500';
      bgClass = 'bg-zinc-950/90';
      indicatorColor = 'bg-emerald-500';
      statusText = 'PROVEN P2';
      break;
    case 'active':
      borderClass = 'border-amber-500';
      bgClass = 'bg-amber-500/10';
      indicatorColor = 'bg-amber-500';
      statusText = 'EVALUATING';
      break;
    case 'blocked':
      borderClass = 'border-red-500/80';
      bgClass = 'bg-red-950/20';
      indicatorColor = 'bg-red-500';
      statusText = 'UNPROVEN';
      break;
    case 'unvisited':
    default:
      borderClass = 'border-hairline';
      bgClass = 'bg-canvas';
      indicatorColor = 'bg-zinc-600';
      statusText = 'INACTIVE';
      break;
  }

  const categoryLabel =
    CATEGORY_LABELS[fact.category] ?? fact.category.toUpperCase();

  return (
    <div
      className={`relative w-[230px] rounded-[2px] ${
        status === 'active' || isActive ? 'border-[1.5px] border-amber-500' : `border ${borderClass}`
      } ${bgClass} p-2.5 transition-colors duration-150 select-none`}
    >
      {/* Target Handle (Left) */}
      {hasTargetHandle && (
        <Handle
          type="target"
          position={Position.Left}
          className="!w-2 !h-2 !rounded-none !bg-zinc-400 !border !border-hairline -left-1"
        />
      )}

      {/* Top Metadata Header */}
      <div className="flex items-center justify-between font-mono text-[9px] mb-1.5 leading-none">
        <span className="text-muted tracking-wider uppercase">
          {categoryLabel}
        </span>
        <div className="flex items-center space-x-1.5">
          <span className={`w-1.5 h-1.5 rounded-none ${indicatorColor}`} />
          <span
            className={`font-semibold tracking-tight ${
              status === 'blocked'
                ? 'text-red-400'
                : status === 'active'
                ? 'text-amber-400'
                : status === 'deduced_phase1'
                ? 'text-sky-400'
                : status === 'initial_proven' || status === 'proven_backward'
                ? 'text-emerald-400'
                : 'text-muted'
            }`}
          >
            {statusText}
          </span>
        </div>
      </div>

      {/* Main Fact Label */}
      <div className="font-sans font-medium text-xs text-primary leading-snug line-clamp-2">
        {fact.label[language]}
      </div>

      {/* Monospace Fact ID Sub-row */}
      <div className="mt-1.5 pt-1 border-t border-hairline/60 flex items-center justify-between text-[10px] font-mono text-muted">
        <span className="truncate">{fact.id}</span>
        {fact.mutuallyExclusiveWith && fact.mutuallyExclusiveWith.length > 0 && (
          <span className="text-zinc-500 text-[9px] ml-1 uppercase" title="Mutual exclusion">
            [mutex]
          </span>
        )}
      </div>

      {/* Source Handle (Right) */}
      {hasSourceHandle && (
        <Handle
          type="source"
          position={Position.Right}
          className="!w-2 !h-2 !rounded-none !bg-zinc-400 !border !border-hairline -right-1"
        />
      )}
    </div>
  );
});

FactNode.displayName = 'FactNode';
