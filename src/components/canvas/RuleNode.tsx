'use client';

import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { RuleNodeData } from '@/lib/engine/graph-layout';

export const RuleNode = memo(({ data }: { data: RuleNodeData }) => {
  const { rule, status, isActive, premisesSummary } = data;

  let ringClass = 'border border-hairline';
  let bgClass = 'bg-surface';
  let indicatorColor = 'bg-zinc-500';
  let statusText = 'Idle';
  let statusColor = 'text-muted';

  switch (status) {
    case 'fired_phase1':
      ringClass = 'border border-sky-500/50';
      bgClass = 'bg-violet-500/[0.06]';
      indicatorColor = 'bg-sky-500';
      statusText = 'Fired (P1)';
      statusColor = 'text-sky-600 dark:text-sky-400';
      break;
    case 'fired_phase2':
      ringClass = 'border border-violet-500/55';
      bgClass = 'bg-violet-500/[0.08]';
      indicatorColor = 'bg-violet-500';
      statusText = 'Fired';
      statusColor = 'text-violet-600 dark:text-violet-400';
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
      statusText = 'Blocked';
      statusColor = 'text-red-600 dark:text-red-400';
      break;
    case 'unvisited':
    default:
      ringClass = 'border border-violet-500/20';
      bgClass = 'bg-violet-500/[0.03]';
      indicatorColor = 'bg-violet-400/45';
      statusText = 'Idle';
      statusColor = 'text-muted';
      break;
  }

  const titleColor =
    status === 'active' || isActive
      ? 'text-amber-700 dark:text-amber-300'
      : status === 'blocked'
      ? 'text-red-600 dark:text-red-400'
      : 'text-violet-600 dark:text-violet-300';

  return (
    <div
      title={premisesSummary}
      className={`relative w-[112px] rounded-2xl shadow-sm ${
        status === 'active' || isActive
          ? 'border-[1.5px] border-amber-500/80'
          : ringClass
      } ${bgClass} px-3 py-2.5 transition-all duration-150 select-none`}
    >
      {/* Target Handle (Left) - Receives premises */}
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2.5 !h-2.5 !rounded-full !bg-zinc-400 !border-2 !border-canvas -left-1.5"
      />

      {/* Gate Title & Status Dot */}
      <div className="flex items-center justify-between mb-1.5">
        <span className={`font-semibold text-xs ${titleColor}`}>
          Rule {rule.id}
        </span>
        <span className={`w-2 h-2 rounded-full ${indicatorColor}`} />
      </div>

      {/* Status & Logic Operator */}
      <div className="flex items-center justify-between text-[11px]">
        <span className={`font-medium ${statusColor}`}>{statusText}</span>
        <span className="px-1.5 py-0.5 rounded-full bg-violet-500/12 text-[10px] font-semibold text-violet-600 dark:text-violet-300">
          {rule.premises.length > 1 ? 'AND' : 'IF'}
        </span>
      </div>

      {/* Source Handle (Right) - Outputs conclusion */}
      <Handle
        type="source"
        position={Position.Right}
        className="!w-2.5 !h-2.5 !rounded-full !bg-zinc-400 !border-2 !border-canvas -right-1.5"
      />
    </div>
  );
});

RuleNode.displayName = 'RuleNode';
