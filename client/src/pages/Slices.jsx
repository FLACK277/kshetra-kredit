import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Sparkles, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { loansAPI, formatINR, getErrorMessage } from '../lib/api';
import { ProgressBar } from '../components/ProgressBar';
import { TrustScoreBadge } from '../components/TrustScoreBadge';

const DEMO_LOAN = {
  id: 'demo-slice-loan',
  purpose: 'Solar Cold-Storage Unit for Village Vegetable Collective',
  amount: 10000,
  amountFunded: 4500,
  repaymentTerm: 12,
  status: 'FUNDING',
  borrower: { name: 'Ram Singh', trustScore: 86 }
};

const Slices = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [openLoans, setOpenLoans] = useState([]);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [sliceAmount, setSliceAmount] = useState(500);
  const [activityFeed, setActivityFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [contributing, setContributing] = useState(false);

  const isLiveLender = user?.role === 'LENDER';

  const loadOpenLoans = useCallback(async () => {
    try {
      const [data, pendingData] = await Promise.all([
        loansAPI.getAll({ status: 'FUNDING', limit: 10 }),
        loansAPI.getAll({ status: 'PENDING', limit: 10 })
      ]);
      const combined = [...(data.loans || []), ...(pendingData.loans || [])];
      setOpenLoans(combined);
      if (combined.length > 0 && isLiveLender) {
        setSelectedLoan(combined[0]);
      } else {
        setSelectedLoan(DEMO_LOAN);
      }
    } catch {
      setSelectedLoan(DEMO_LOAN);
    } finally {
      setLoading(false);
    }
  }, [isLiveLender]);

  useEffect(() => {
    let active = true;
    Promise.all([
      loansAPI.getAll({ status: 'FUNDING', limit: 10 }),
      loansAPI.getAll({ status: 'PENDING', limit: 10 })
    ])
      .then(([data, pendingData]) => {
        if (!active) return;
        const combined = [...(data.loans || []), ...(pendingData.loans || [])];
        setOpenLoans(combined);
        if (combined.length > 0 && isLiveLender) {
          setSelectedLoan(combined[0]);
        } else {
          setSelectedLoan(DEMO_LOAN);
        }
      })
      .catch(() => {
        if (active) setSelectedLoan(DEMO_LOAN);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isLiveLender]);

  const activeLoan = selectedLoan || DEMO_LOAN;
  const remaining = Math.max((activeLoan.amount || 0) - (activeLoan.amountFunded || 0), 0);

  const handleContribute = async () => {
    const contribution = Math.min(sliceAmount, remaining);
    if (contribution < 100) return;

    if (isLiveLender && activeLoan.id !== 'demo-slice-loan') {
      setContributing(true);
      try {
        await loansAPI.fund(activeLoan.id || activeLoan._id, contribution);
        setActivityFeed((prev) => [
          {
            id: Date.now(),
            text: `${user.name} funded a ${formatINR(contribution)} slice`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          },
          ...prev
        ]);
        showToast({
          title: 'Slice funded!',
          description: `Added ${formatINR(contribution)} to "${activeLoan.purpose}"`
        });
        await loadOpenLoans();
      } catch (err) {
        showToast({
          title: 'Slice contribution failed',
          description: getErrorMessage(err),
          variant: 'error'
        });
      } finally {
        setContributing(false);
      }
    } else {
      setSelectedLoan((prev) => {
        if (!prev) return prev;
        const nextFunded = Math.min(prev.amount, prev.amountFunded + contribution);
        return {
          ...prev,
          amountFunded: nextFunded,
          status: nextFunded >= prev.amount ? 'FUNDED' : 'FUNDING'
        };
      });
      setActivityFeed((prev) => [
        {
          id: Date.now(),
          text: `Simulated slice contribution: ${formatINR(contribution)}`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
        ...prev
      ]);
      showToast({
        title: 'Demo slice added',
        description: `Simulated ${formatINR(contribution)} slice contribution.`
      });
    }
  };

  return (
    <main className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="badge bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200">
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            {isLiveLender ? 'Live MongoDB Slice Funding' : 'Interactive Slice Studio'}
          </span>
          <h1 className="page-title mt-2">Kshetra Slices</h1>
          <p className="page-subtitle">
            Fund community loans in small, manageable slices starting at ₹100.
          </p>
        </div>

        {!isLiveLender && (
          <Link to="/login" className="btn-primary">
            Sign in as Lender for Live Funding
          </Link>
        )}
      </div>

      {loading ? (
        <div aria-busy="true" aria-label="Loading slices">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-8" aria-hidden="true">
            <div className="card lg:col-span-3 p-6 space-y-4">
              <div className="skeleton h-6 w-2/3" />
              <div className="skeleton-text w-1/3" />
              <div className="skeleton h-3 w-full rounded-full" />
              <div className="skeleton h-11 w-full" />
            </div>
            <div className="card lg:col-span-2 p-6 space-y-3">
              <div className="skeleton h-5 w-1/2" />
              <div className="skeleton-text w-full" />
              <div className="skeleton-text w-5/6" />
            </div>
          </div>
          <span className="sr-only">Loading slices…</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-8">
          <div className="card lg:col-span-3 p-4 sm:p-6 space-y-6">
            {isLiveLender && openLoans.length > 0 && (
              <div>
                <label
                  htmlFor="slice-loan-select"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Select Open Community Loan
                </label>
                <select
                  id="slice-loan-select"
                  value={activeLoan.id || activeLoan._id}
                  onChange={(e) => {
                    const found = openLoans.find((l) => (l.id || l._id) === e.target.value);
                    if (found) setSelectedLoan(found);
                  }}
                  className="select font-semibold"
                >
                  {openLoans.map((l) => (
                    <option key={l.id || l._id} value={l.id || l._id}>
                      {l.purpose} ({formatINR(l.amount - l.amountFunded)} left)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {activeLoan.purpose}
                </h2>
                <span className="badge shrink-0 bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200">
                  {activeLoan.status}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                <span>Borrower: {activeLoan.borrower?.name || 'Community Member'}</span>
                <TrustScoreBadge score={activeLoan.borrower?.trustScore ?? 85} />
              </div>
            </div>

            <ProgressBar current={activeLoan.amountFunded} target={activeLoan.amount} />

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-slate-700 dark:text-slate-200">
                Target:{' '}
                <strong className="text-slate-900 dark:text-white tabular-nums">
                  {formatINR(activeLoan.amount)}
                </strong>
              </span>
              <span className="text-slate-700 dark:text-slate-200">
                Remaining:{' '}
                <strong className="text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {formatINR(remaining)}
                </strong>
              </span>
            </div>

            {remaining > 0 ? (
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap gap-2">
                  {[100, 500, 1000, 2500]
                    .filter((amt) => amt <= remaining)
                    .map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setSliceAmount(amt)}
                        className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors ${
                          sliceAmount === amt
                            ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {formatINR(amt)}
                      </button>
                    ))}
                </div>

                <button
                  type="button"
                  disabled={contributing}
                  onClick={handleContribute}
                  className="btn-amber w-full !py-3"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {contributing
                      ? 'Processing Slice...'
                      : `Contribute ${formatINR(Math.min(sliceAmount, remaining))} Slice`}
                  </span>
                </button>
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-4 flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span>Goal reached! This loan is 100% funded.</span>
              </div>
            )}
          </div>

          <aside className="card lg:col-span-2 p-4 sm:p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Live Slice Activity
            </h2>
            {activityFeed.length > 0 ? (
              <ul className="space-y-2.5">
                {activityFeed.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {item.text}
                    </span>
                    <span className="text-slate-400 shrink-0">{item.time}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="empty-state !p-6">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">No slice activity yet</p>
                <p className="text-sm text-slate-700 dark:text-slate-200">
                  Slice contributions you make will appear here in real time.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  );
};

export default Slices;
