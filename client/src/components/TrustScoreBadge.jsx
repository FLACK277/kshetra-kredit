import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const TrustScoreBadge = ({ score = 70 }) => {
  const num = Number(score) || 0;
  const color =
    num >= 85
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
      : num >= 70
        ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800'
        : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';

  return (
    <span
      className={`badge border ${color}`}
      title={`Borrower Trust Score: ${num}/100`}
    >
      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
      <span>Trust {num}</span>
    </span>
  );
};
