import React from 'react';

const ACCENTS = {
  emerald: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
  amber: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300',
  sky: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300',
  slate: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
};

export const StatCard = ({ label, value, icon, helper, accent = 'emerald' }) => {
  return (
    <div className="card card-hover p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            {label}
          </p>
          <p className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums break-words">
            {value}
          </p>
          {helper && (
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">{helper}</p>
          )}
        </div>
        <div className={`p-2.5 rounded-xl shrink-0 ${ACCENTS[accent] || ACCENTS.emerald}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};
