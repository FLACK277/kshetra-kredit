import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Wallet, Target, TrendingUp, Users, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useToast } from '../contexts/ToastContext';
import { loansAPI, formatINR, getErrorMessage } from '../lib/api';
import { StatCard } from '../components/StatCard';
import { LoanCard } from '../components/LoanCard';
import { FundLoanModal } from '../components/FundLoanModal';

const Marketplace = () => {
  const { user } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();

  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedLoan, setSelectedLoan] = useState(null);

  const fetchLoans = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await loansAPI.getAll({
        status: statusFilter,
        search: search.trim() || undefined,
        sort: sortBy,
        limit: 30
      });
      setLoans(data.loans || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load marketplace loans'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLoans();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchLoans]);

  const handleConfirmFund = async (loanId, amount) => {
    await loansAPI.fund(loanId, amount);
    showToast({
      title: 'Slice funded!',
      description: `You invested ${formatINR(amount)} in this community loan.`
    });
    await fetchLoans();
  };

  const totalOpenAmount = loans.reduce(
    (sum, l) =>
      sum + (['PENDING', 'FUNDING'].includes(l.status) ? Math.max(l.amount - l.amountFunded, 0) : 0),
    0
  );
  const openCount = loans.filter((l) => ['PENDING', 'FUNDING'].includes(l.status)).length;
  const uniqueBorrowers = new Set(loans.map((l) => l.borrower?.id || l.borrower?._id).filter(Boolean))
    .size;

  return (
    <main className="page-container">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">{t('marketplace.title')}</h1>
          <p className="page-subtitle">{t('marketplace.subtitle')}</p>
        </div>

        {!user && (
          <Link to="/login" className="btn-primary shrink-0">
            Sign in as Lender to Fund
          </Link>
        )}
      </div>

      <section aria-label="Marketplace overview" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Available to Fund"
          value={formatINR(totalOpenAmount)}
          icon={<Wallet className="w-5 h-5" aria-hidden="true" />}
          accent="emerald"
        />
        <StatCard
          label="Open Requests"
          value={openCount}
          icon={<Target className="w-5 h-5" aria-hidden="true" />}
          accent="amber"
        />
        <StatCard
          label="Fixed Return"
          value="8% p.a."
          icon={<TrendingUp className="w-5 h-5" aria-hidden="true" />}
          accent="sky"
        />
        <StatCard
          label="Borrowers"
          value={uniqueBorrowers}
          icon={<Users className="w-5 h-5" aria-hidden="true" />}
          accent="slate"
        />
      </section>

      <section aria-label="Filter and search loans" className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search loans by purpose or borrower"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('marketplace.searchPlaceholder')}
              className="input pl-10"
            />
          </div>

          <select
            aria-label="Filter by loan status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="select"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="FUNDING">Funding</option>
            <option value="FUNDED">Funded</option>
            <option value="REPAID">Repaid</option>
          </select>

          <select
            aria-label="Sort loans"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="select"
          >
            <option value="newest">Newest First</option>
            <option value="amount-high">Highest Amount</option>
            <option value="amount-low">Lowest Amount</option>
            <option value="trust-score">Highest Trust Score</option>
          </select>
        </div>
      </section>

      {error && (
        <div role="alert" className="alert-error">
          <div className="flex items-center gap-2 text-sm font-medium text-rose-800 dark:text-rose-200">
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={fetchLoans} className="btn-danger shrink-0">
            {t('common.retry')}
          </button>
        </div>
      )}

      {loading ? (
        <div aria-label="Loading loans" aria-busy="true">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="card p-5 space-y-4">
                <div className="skeleton h-5 w-3/4" />
                <div className="skeleton-text w-1/2" />
                <div className="skeleton h-16 w-full" />
                <div className="skeleton h-2.5 w-full rounded-full" />
                <div className="skeleton h-11 w-full" />
              </div>
            ))}
          </div>
          <span className="sr-only">Loading loans…</span>
        </div>
      ) : loans.length > 0 ? (
        <section aria-label="Loan listings" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {loans.map((loan) => {
            const borrowerId = loan.borrower?.id || loan.borrower?._id;
            const isOwnLoan = Boolean(user && borrowerId === (user.id || user._id));
            return (
              <LoanCard
                key={loan.id || loan._id}
                loan={loan}
                canFund={user?.role === 'LENDER'}
                isOwnLoan={isOwnLoan}
                onSelectFund={setSelectedLoan}
              />
            );
          })}
        </section>
      ) : (
        <div className="empty-state">
          <p className="text-base font-bold text-slate-900 dark:text-white">No matching loans found</p>
          <p className="text-sm text-slate-700 dark:text-slate-200">
            Try clearing your search term or switching the status filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('ALL');
              setSortBy('newest');
            }}
            className="btn-secondary"
          >
            {t('common.clearFilters')}
          </button>
        </div>
      )}

      <FundLoanModal
        loan={selectedLoan}
        isOpen={Boolean(selectedLoan)}
        onClose={() => setSelectedLoan(null)}
        onConfirm={handleConfirmFund}
      />
    </main>
  );
};

export default Marketplace;
