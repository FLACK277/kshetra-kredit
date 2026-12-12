import React from 'react';
import { formatINR } from '../lib/api';

export const ProgressBar = ({ current = 0, target = 1, label = 'Funding Progress' }) => {
  const safeTarget = Math.max(Number(target) || 1, 1);
  const safeCurrent = Math.max(Number(current) || 0, 0);
  const pct = Math.min(Math.round((safeCurrent / safeTarget) * 100), 100);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
        <span className="text-slate-700 dark:text-slate-200 tabular-nums">
          {formatINR(safeCurrent)} funded
        </span>
        <span className="text-emerald-700 dark:text-emerald-300 tabular-nums">{pct}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
