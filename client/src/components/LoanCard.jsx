import React from 'react';
import { Calendar, Clock, User as UserIcon, CheckCircle2 } from 'lucide-react';
import { TrustScoreBadge } from './TrustScoreBadge';
import { CreditScoreBadge } from './CreditScoreBadge';
import { ProgressBar } from './ProgressBar';
import { formatINR } from '../lib/api';

const STATUS_STYLES = {
  PENDING: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  FUNDING: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  FUNDED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  REPAID: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'
};

export const LoanCard = ({
  loan,
  canFund = false,
  isOwnLoan = false,
  onSelectFund,
  actionSlot
}) => {
  const remaining = Math.max((loan.amount || 0) - (loan.amountFunded || 0), 0);
  const isOpen = ['PENDING', 'FUNDING'].includes(loan.status) && remaining > 0;
  const borrower = loan.borrower || {};

  return (
    <article className="card card-hover flex flex-col justify-between p-4 sm:p-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-2 break-words">
            {loan.purpose}
          </h3>
          <span
            className={`badge shrink-0 ${STATUS_STYLES[loan.status] || STATUS_STYLES.PENDING}`}
          >
            {loan.status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-700 dark:text-slate-200">
          {borrower.name && (
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <UserIcon className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              {borrower.name}
            </span>
          )}
          <TrustScoreBadge score={borrower.trustScore ?? 70} />
          <CreditScoreBadge score={borrower.creditScore ?? 650} />
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-center">
          <div>
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">Target</p>
            <p className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
              {formatINR(loan.amount)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">Term</p>
            <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              {loan.repaymentTerm}m
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">Return</p>
            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
              {loan.interestRate ?? 8}% p.a.
            </p>
          </div>
        </div>

        <ProgressBar current={loan.amountFunded} target={loan.amount} />
      </div>

      <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            {new Date(loan.createdAt).toLocaleDateString('en-IN')}
          </span>
          {isOpen ? (
            <span className="font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
              {formatINR(remaining)} needed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Fully Funded
            </span>
          )}
        </div>

        {canFund && isOpen && !isOwnLoan && (
          <button type="button" onClick={() => onSelectFund?.(loan)} className="btn-primary w-full">
            Fund This Loan ({formatINR(remaining)} left)
          </button>
        )}

        {actionSlot}
      </div>
    </article>
  );
};
