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
  const {
    fact,
    status,
    isActive,
    hasTargetHandle,
    hasSourceHandle,
    isTargetGoal,
    mutexLabels,
  } = data;

  let ringClass = 'border border-hairline';
  let bgClass = 'bg-surface';
  let indicatorColor = 'bg-zinc-500';
  let statusText = 'Off';
  let statusColor = 'text-muted';

  switch (status) {
    case 'initial_proven':
      ringClass = 'border border-sky-500/45';
      bgClass = 'bg-elevated';
      indicatorColor = 'bg-sky-500';
      statusText = 'Active';
      statusColor = 'text-sky-600 dark:text-sky-400';
      break;
    case 'deduced_phase1':
      ringClass = 'border border-sky-500/65';
      bgClass = 'bg-sky-500/[0.06]';
      indicatorColor = 'bg-sky-500';
      statusText = 'Phase 1';
      statusColor = 'text-sky-600 dark:text-sky-400';
      break;
    case 'deduced_forward':
    case 'proven_backward':
      ringClass = 'border border-emerald-500/55';
      bgClass = 'bg-emerald-500/[0.06]';
      indicatorColor = 'bg-emerald-500';
      statusText = 'Proven';
      statusColor = 'text-emerald-600 dark:text-emerald-400';
      break;
    case 'active':
      ringClass = 'border-[1.5px] border-amber-500/80';
      bgClass = 'bg-amber-500/10';
      indicatorColor = 'bg-amber-500';
      statusText = 'Checking';
      statusColor = 'text-amber-600 dark:text-amber-400';
      break;
    case 'blocked':
      ringClass = 'border border-red-500/50';
      bgClass = 'bg-red-500/10';
      indicatorColor = 'bg-red-500';
      statusText = 'Missing';
      statusColor = 'text-red-600 dark:text-red-400';
      break;
    case 'unvisited':
    default:
      ringClass = 'border border-hairline';
      bgClass = 'bg-surface/90 opacity-90';
      indicatorColor = 'bg-zinc-500';
      statusText = hasTargetHandle ? 'Idle' : 'Off';
      statusColor = 'text-muted';
      break;
  }

  const categoryLabel =
    CATEGORY_LABELS[fact.category] ?? fact.category;

  return (
    <div
      className={`relative w-[176px] rounded-2xl shadow-sm ${
        status === 'active' || isActive
          ? 'border-[1.5px] border-amber-500/80'
          : isTargetGoal && status === 'unvisited'
          ? 'border-[1.5px] border-emerald-500/35'
          : ringClass
      } ${bgClass} px-3.5 py-2.5 transition-all duration-150 select-none ${
        !hasTargetHandle ? 'cursor-pointer hover:border-sky-500/60' : ''
      }`}
    >
      {/* Target Handle (Left) */}
      {hasTargetHandle && (
        <Handle
          type="target"
          position={Position.Left}
          className="!w-2.5 !h-2.5 !rounded-full !bg-zinc-400 !border-2 !border-canvas -left-1.5"
        />
      )}

      {/* Top Header: Type & Status */}
      <div className="flex items-center justify-between text-[11px] mb-1.5 leading-none gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`truncate ${
              fact.category === 'goal'
                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                : 'text-sky-600/85 dark:text-sky-400/85 font-medium'
            }`}
          >
            {categoryLabel}
          </span>
          {isTargetGoal && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">
              Target
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`w-1.5 h-1.5 rounded-full ${indicatorColor}`} />
          <span className={`font-medium ${statusColor}`}>
            {statusText}
          </span>
        </div>
      </div>

      {/* Main Fact Label */}
      <div className="font-sans font-medium text-[13px] text-primary leading-snug">
        {fact.label}
      </div>

      {/* Mutual Exclusion Hint on Unconnected Reference Facts */}
      {!hasSourceHandle && !hasTargetHandle && mutexLabels && mutexLabels.length > 0 && (
        <div className="mt-1.5 text-[10px] text-amber-600/85 dark:text-amber-400/85 truncate">
          Blocks: {mutexLabels.join(', ')}
        </div>
      )}

      {/* Source Handle (Right) */}
      {hasSourceHandle && (
        <Handle
          type="source"
          position={Position.Right}
          className="!w-2.5 !h-2.5 !rounded-full !bg-zinc-400 !border-2 !border-canvas -right-1.5"
        />
      )}
    </div>
  );
});

FactNode.displayName = 'FactNode';
