'use client';

import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { RuleNodeData } from '@/lib/engine/graph-layout';

export const RuleNode = memo(({ data }: { data: RuleNodeData }) => {
  const { rule, status, isActive } = data;

  let borderClass = 'border-hairline';
  let bgClass = 'bg-canvas';
  let indicatorColor = 'bg-zinc-500';
  let statusText = 'Idle';
  let statusColor = 'text-muted';

  switch (status) {
    case 'fired_phase1':
      borderClass = 'border-sky-500/80';
      bgClass = 'bg-surface';
      indicatorColor = 'bg-sky-500';
      statusText = 'Fired (P1)';
      statusColor = 'text-sky-500';
      break;
    case 'fired_phase2':
      borderClass = 'border-emerald-500';
      bgClass = 'bg-surface';
      indicatorColor = 'bg-emerald-500';
      statusText = 'Fired';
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
      statusText = 'Blocked';
      statusColor = 'text-red-500';
      break;
    case 'unvisited':
    default:
      borderClass = 'border-hairline';
      bgClass = 'bg-canvas opacity-75';
      indicatorColor = 'bg-zinc-500';
      statusText = 'Idle';
      statusColor = 'text-muted';
      break;
  }

  return (
    <div
      className={`relative w-[124px] rounded-[2px] ${
        status === 'active' || isActive
          ? 'border-[1.5px] border-amber-500'
          : `border ${borderClass}`
      } ${bgClass} px-2.5 py-2 transition-colors duration-150 select-none`}
    >
      {/* Target Handle (Left) - Receives premises */}
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !rounded-none !bg-zinc-400 !border !border-hairline -left-1"
      />

      {/* Gate Title & Status Dot */}
      <div className="flex items-center justify-between mb-1">
        <span className="font-mono font-bold text-xs text-primary">
          Rule {rule.id}
        </span>
        <span className={`w-1.5 h-1.5 ${indicatorColor}`} />
      </div>

      {/* Status & Logic Operator */}
      <div className="flex items-center justify-between font-mono text-[10px]">
        <span className={statusColor}>{statusText}</span>
        <span className="text-muted">{rule.premises.length > 1 ? 'AND' : 'IF'}</span>
      </div>

      {/* Source Handle (Right) - Outputs conclusion */}
      <Handle
        type="source"
        position={Position.Right}
        className="!w-2 !h-2 !rounded-none !bg-zinc-400 !border !border-hairline -right-1"
      />
    </div>
  );
});

RuleNode.displayName = 'RuleNode';
