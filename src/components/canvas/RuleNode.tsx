'use client';

import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { RuleNodeData } from '@/lib/engine/graph-layout';

const TIER_LABELS: Record<string, string> = {
  sensor_abstraction: 'SENSOR',
  diagnostic: 'DIAGNOSTIC',
  dispatch: 'DISPATCH',
};

export const RuleNode = memo(({ data }: { data: RuleNodeData }) => {
  const { rule, status, isActive, language = 'en' } = data;

  let borderClass = 'border-hairline';
  let bgClass = 'bg-canvas';
  let indicatorColor = 'bg-zinc-600';
  let statusText = 'INACTIVE';

  switch (status) {
    case 'fired_phase1':
      borderClass = 'border-sky-500/80';
      bgClass = 'bg-zinc-950/80';
      indicatorColor = 'bg-sky-500';
      statusText = 'P1 · FWD';
      break;
    case 'fired_phase2':
      borderClass = 'border-emerald-500';
      bgClass = 'bg-zinc-950/90';
      indicatorColor = 'bg-emerald-500';
      statusText = 'FIRED';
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
      statusText = 'BLOCKED';
      break;
    case 'unvisited':
    default:
      borderClass = 'border-hairline';
      bgClass = 'bg-canvas';
      indicatorColor = 'bg-zinc-600';
      statusText = 'INACTIVE';
      break;
  }

  const tierLabel =
    TIER_LABELS[rule.tier] ?? rule.tier.toUpperCase();

  return (
    <div
      className={`relative w-[130px] rounded-[2px] ${
        status === 'active' || isActive ? 'border-[1.5px] border-amber-500' : `border ${borderClass}`
      } ${bgClass} p-2 transition-colors duration-150 select-none`}
    >
      {/* Target Handle (Left) - Receives premises */}
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !rounded-none !bg-zinc-400 !border !border-hairline -left-1"
      />

      {/* Top Metadata */}
      <div className="flex items-center justify-between font-mono text-[9px] mb-1 leading-none">
        <span className="text-muted tracking-wider uppercase">{tierLabel}</span>
        <div className="flex items-center space-x-1">
          <span className={`w-1.5 h-1.5 rounded-none ${indicatorColor}`} />
          <span
            className={`font-semibold text-[8.5px] ${
              status === 'blocked'
                ? 'text-red-400'
                : status === 'active'
                ? 'text-amber-400'
                : status === 'fired_phase1'
                ? 'text-sky-400'
                : status === 'fired_phase2'
                ? 'text-emerald-400'
                : 'text-muted'
            }`}
          >
            {statusText}
          </span>
        </div>
      </div>

      {/* Gate Title */}
      <div className="font-mono font-bold text-xs text-primary flex items-center space-x-1.5">
        <span className="text-secondary font-normal">∧</span>
        <span>{rule.id}</span>
      </div>

      {/* Formula hint */}
      <div className="mt-1 text-[8.5px] font-mono text-muted truncate leading-tight">
        {rule.premises.length} prem. → {rule.conclusion}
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
