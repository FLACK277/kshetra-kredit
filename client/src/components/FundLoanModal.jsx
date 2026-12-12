import React, { useEffect, useState } from 'react';
import { X, Shield, TrendingUp, Loader2 } from 'lucide-react';
import { formatINR } from '../lib/api';

const FundLoanModalInner = ({ loan, onClose, onConfirm }) => {
  const remaining = Math.max((loan.amount || 0) - (loan.amountFunded || 0), 0);
  const minSlice = Math.min(100, remaining);
  const [amount, setAmount] = useState(Math.min(1000, remaining));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitting, onClose]);

  const numericAmount = Number(amount) || 0;
  const annualRate = (loan.interestRate ?? 8) / 100;
  const estimatedInterest =
    Math.round(numericAmount * annualRate * ((loan.repaymentTerm || 12) / 12) * 100) / 100;
  const totalExpected = Math.round((numericAmount + estimatedInterest) * 100) / 100;

  const presets = [500, 1000, 2500, remaining].filter(
    (v, idx, arr) => v >= minSlice && v <= remaining && arr.indexOf(v) === idx
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (numericAmount < 100) {
      setError('Minimum funding slice is ₹100.');
      return;
    }
    if (numericAmount > remaining) {
      setError(`Maximum remaining funding needed is ${formatINR(remaining)}.`);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onConfirm(loan.id || loan._id, numericAmount);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Unable to fund loan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fund-modal-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="fund-modal-title" className="text-xl font-extrabold text-slate-900 dark:text-white">
              Fund This Loan
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-200 mt-1 line-clamp-2">
              {loan.borrower?.name ? `${loan.borrower.name} — ` : ''}
              {loan.purpose}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 min-w-[44px] min-h-[44px] inline-flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="fund-amount-input" className="field-label !mb-0">
                Slice Amount (INR)
              </label>
              <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 tabular-nums">
                Remaining: {formatINR(remaining)}
              </span>
            </div>

            <input
              id="fund-amount-input"
              type="number"
              inputMode="numeric"
              min={100}
              max={remaining}
              step={50}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'fund-amount-error' : undefined}
              className={`input font-bold ${error ? 'input-error' : ''}`}
              required
            />
            {error && (
              <p id="fund-amount-error" role="alert" className="field-error">
                {error}
              </p>
            )}

            <input
              type="range"
              aria-label="Funding slice slider"
              aria-describedby={error ? 'fund-amount-error' : undefined}
              min={100}
              max={Math.max(remaining, 100)}
              step={50}
              value={Math.min(Math.max(numericAmount, 100), Math.max(remaining, 100))}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full accent-emerald-600 min-h-[44px]"
            />

            {presets.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(preset)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:border-emerald-400"
                  >
                    {preset === remaining ? `Max (${formatINR(preset)})` : formatINR(preset)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
              <span>Return Projection ({loan.interestRate ?? 8}% p.a.)</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-300">Your Slice</span>
              <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                {formatINR(numericAmount)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-300">
                Est. Interest ({loan.repaymentTerm}m)
              </span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                +{formatINR(estimatedInterest, { decimals: 2 })}
              </span>
            </div>
            <div className="flex justify-between text-sm pt-2 border-t border-emerald-200/70 dark:border-emerald-900">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Total Expected Return
              </span>
              <span className="font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {formatINR(totalExpected, { decimals: 2 })}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-xs text-slate-600 dark:text-slate-300">
            <Shield className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" aria-hidden="true" />
            <span>
              Diversifying across multiple borrower slices helps reduce concentration risk.
            </span>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <button type="button" onClick={onClose} disabled={submitting} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary flex-1">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Funding...</span>
                </>
              ) : (
                <span>Fund {formatINR(numericAmount)}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const FundLoanModal = ({ loan, isOpen, onClose, onConfirm }) => {
  if (!isOpen || !loan) return null;
  return (
    <FundLoanModalInner
      key={loan.id || loan._id}
      loan={loan}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
};
