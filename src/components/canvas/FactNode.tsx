'use client';

import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { FactNodeData } from '@/lib/engine/graph-layout';

const CATEGORY_LABELS: Record<string, string> = {
  observation: 'Sensor',
  context: 'Context',
  resource: 'Resource',
  intermediate: 'Derived',
  goal: 'Goal',
};

export const FactNode = memo(({ data }: { data: FactNodeData }) => {
  const { fact, status, isActive, language = 'en', hasTargetHandle, hasSourceHandle } = data;

  let borderClass = 'border-hairline';
  let bgClass = 'bg-canvas';
  let indicatorColor = 'bg-zinc-500';
  let statusText = 'Off';
  let statusColor = 'text-muted';

  switch (status) {
    case 'initial_proven':
      borderClass = 'border-emerald-500/80';
      bgClass = 'bg-surface';
      indicatorColor = 'bg-emerald-500';
      statusText = 'Active';
      statusColor = 'text-emerald-500';
      break;
    case 'deduced_phase1':
      borderClass = 'border-sky-500/80';
      bgClass = 'bg-surface';
      indicatorColor = 'bg-sky-500';
      statusText = 'Phase 1';
      statusColor = 'text-sky-500';
      break;
    case 'deduced_forward':
    case 'proven_backward':
      borderClass = 'border-emerald-500';
      bgClass = 'bg-surface';
      indicatorColor = 'bg-emerald-500';
      statusText = 'Proven';
      statusColor = 'text-emerald-500';
      break;
    case 'active':
      borderClass = 'border-amber-500';
      bgClass = 'bg-amber-500/10';
      indicatorColor = 'bg-amber-500';
      statusText = 'Checking';
      statusColor = 'text-amber-500';
      break;
    case 'blocked':
      borderClass = 'border-red-500/80';
      bgClass = 'bg-red-500/10';
      indicatorColor = 'bg-red-500';
      statusText = 'Missing';
      statusColor = 'text-red-500';
      break;
    case 'unvisited':
    default:
      borderClass = 'border-hairline';
      bgClass = 'bg-canvas opacity-75';
      indicatorColor = 'bg-zinc-500';
      statusText = hasTargetHandle ? 'Idle' : 'Off';
      statusColor = 'text-muted';
      break;
  }

  const categoryLabel =
    CATEGORY_LABELS[fact.category] ?? fact.category;

  return (
    <div
      className={`relative w-[220px] rounded-[2px] ${
        status === 'active' || isActive
          ? 'border-[1.5px] border-amber-500'
          : `border ${borderClass}`
      } ${bgClass} px-3 py-2.5 transition-colors duration-150 select-none ${
        !hasTargetHandle ? 'cursor-pointer hover:border-emerald-500/60' : ''
      }`}
    >
      {/* Target Handle (Left) */}
      {hasTargetHandle && (
        <Handle
          type="target"
          position={Position.Left}
          className="!w-2 !h-2 !rounded-none !bg-zinc-400 !border !border-hairline -left-1"
        />
      )}

      {/* Top Header: Type & Status */}
      <div className="flex items-center justify-between text-[10px] mb-1 leading-none">
        <span className="text-muted font-mono uppercase tracking-wider">
          {categoryLabel}
        </span>
        <div className="flex items-center gap-1.5 font-mono">
          <span className={`w-1.5 h-1.5 ${indicatorColor}`} />
          <span className={`font-semibold ${statusColor}`}>
            {statusText}
          </span>
        </div>
      </div>

      {/* Main Fact Label */}
      <div className="font-sans font-medium text-xs text-primary leading-snug">
        {fact.label[language]}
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
