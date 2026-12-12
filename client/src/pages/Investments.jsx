import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, TrendingUp, PieChart, Layers, AlertCircle } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { dashboardAPI, formatINR, getErrorMessage } from '../lib/api';
import { StatCard } from '../components/StatCard';
import { TrustScoreBadge } from '../components/TrustScoreBadge';
import { ProgressBar } from '../components/ProgressBar';

const Investments = () => {
  const { t } = useI18n();
  const [stats, setStats] = useState(null);
  const [investments, setInvestments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadInvestments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, invRes] = await Promise.all([
        dashboardAPI.getStats(),
        dashboardAPI.getMyInvestments({ limit: 30 })
      ]);
      setStats(statsRes);
      setInvestments(invRes.investments || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load investments'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([dashboardAPI.getStats(), dashboardAPI.getMyInvestments({ limit: 30 })])
      .then(([statsRes, invRes]) => {
        if (!active) return;
        setStats(statsRes);
        setInvestments(invRes.investments || []);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Unable to load investments'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalInvested = stats?.totalInvested ?? 0;
  const expectedReturns = stats?.expectedReturns ?? 0;
  const totalReturns = stats?.totalReturns ?? 0;
  const portfolioValue = totalInvested + expectedReturns;

  return (
    <main className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">{t('investments.title')}</h1>
          <p className="page-subtitle">{t('investments.subtitle')}</p>
        </div>

        <Link to="/marketplace" className="btn-primary">
          Explore More Loans
        </Link>
      </div>

      {error && (
        <div role="alert" className="alert-error">
          <div className="flex items-center gap-2 text-sm font-medium text-rose-800 dark:text-rose-200">
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={loadInvestments} className="btn-danger shrink-0">
            {t('common.retry')}
          </button>
        </div>
      )}

      {loading ? (
        <div aria-label="Loading investments" aria-busy="true">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="card p-5 space-y-3">
                <div className="skeleton-text w-2/3" />
                <div className="skeleton h-7 w-1/2" />
              </div>
            ))}
          </div>
          <div className="space-y-4 mt-6" aria-hidden="true">
            {[0, 1].map((i) => (
              <div key={i} className="card p-6 space-y-4">
                <div className="skeleton h-5 w-1/2" />
                <div className="skeleton h-2.5 w-full rounded-full" />
                <div className="skeleton-text w-1/3" />
              </div>
            ))}
          </div>
          <span className="sr-only">Loading investments…</span>
        </div>
      ) : (
        <>
          <section aria-label="Portfolio summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Invested"
              value={formatINR(totalInvested)}
              icon={<Wallet className="w-5 h-5" aria-hidden="true" />}
              accent="emerald"
            />
            <StatCard
              label="Expected Interest"
              value={`+${formatINR(expectedReturns, { decimals: 2 })}`}
              icon={<TrendingUp className="w-5 h-5" aria-hidden="true" />}
              accent="sky"
            />
            <StatCard
              label="Projected Portfolio"
              value={formatINR(portfolioValue, { decimals: 2 })}
              icon={<PieChart className="w-5 h-5" aria-hidden="true" />}
              accent="amber"
            />
            <StatCard
              label="Active Slices"
              value={stats?.activeInvestments ?? 0}
              helper={`${formatINR(totalReturns, { decimals: 2 })} repaid`}
              icon={<Layers className="w-5 h-5" aria-hidden="true" />}
              accent="slate"
            />
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              My Investment Portfolio
            </h2>

            {investments.length > 0 ? (
              <div className="space-y-4">
                {investments.map((inv) => {
                  const loan = inv.loanRequest || {};
                  return (
                    <article key={inv.id || inv._id} className="card card-hover p-4 sm:p-6">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div className="flex-1 space-y-3 min-w-0">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-lg font-bold text-slate-900 dark:text-white break-words">
                                {loan.purpose}
                              </h3>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                                <span>Borrower: {loan.borrower?.name || 'Community Member'}</span>
                                <TrustScoreBadge score={loan.borrower?.trustScore ?? 70} />
                              </div>
                            </div>
                            <span className="badge shrink-0 bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200">
                              {loan.status}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            <div>
                              <span className="text-slate-600 dark:text-slate-300">My Slice</span>
                              <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                                {formatINR(inv.amount)}
                              </p>
                            </div>
                            <div>
                              <span className="text-slate-600 dark:text-slate-300">Loan Target</span>
                              <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                                {formatINR(loan.amount)}
                              </p>
                            </div>
                            <div>
                              <span className="text-slate-600 dark:text-slate-300">Term</span>
                              <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                                {loan.repaymentTerm} months
                              </p>
                            </div>
                            <div>
                              <span className="text-slate-600 dark:text-slate-300">Date</span>
                              <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                                {new Date(inv.createdAt).toLocaleDateString('en-IN')}
                              </p>
                            </div>
                          </div>

                          <ProgressBar current={loan.amountFunded} target={loan.amount} />
                        </div>

                        <div className="lg:w-48 lg:text-right border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-4 lg:pt-0 lg:pl-6 space-y-1">
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                            Expected Interest
                          </p>
                          <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                            +{formatINR(inv.expectedReturn ?? 0, { decimals: 2 })}
                          </p>
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 tabular-nums">
                            Repaid so far: {formatINR(inv.earnedReturn ?? 0, { decimals: 2 })}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">
                <p className="text-base font-bold text-slate-900 dark:text-white">No investments yet</p>
                <p className="text-sm text-slate-700 dark:text-slate-200">
                  Visit the marketplace to fund your first community loan slice.
                </p>
                <Link to="/marketplace" className="btn-primary">
                  Browse Marketplace
                </Link>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
};

export default Investments;
