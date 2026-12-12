import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Wallet,
  Target,
  TrendingUp,
  ShieldCheck,
  Award,
  Clock,
  CheckCircle2,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useToast } from '../contexts/ToastContext';
import {
  dashboardAPI,
  loansAPI,
  repaymentsAPI,
  formatINR,
  getErrorMessage
} from '../lib/api';
import { StatCard } from '../components/StatCard';
import { LoanCard } from '../components/LoanCard';

const BorrowerDashboard = () => {
  const { user, refreshUser } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();

  const [stats, setStats] = useState(null);
  const [loans, setLoans] = useState([]);
  const [repayments, setRepayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    amount: '',
    repaymentTerm: '12',
    purpose: ''
  });
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);
  const [payingId, setPayingId] = useState(null);

  const loadDashboard = useCallback(async ({ showSpinner = true } = {}) => {
    if (showSpinner) setLoading(true);
    setLoadError('');
    try {
      const [statsRes, loansRes, scheduleRes] = await Promise.all([
        dashboardAPI.getStats(),
        dashboardAPI.getMyLoans({ limit: 20 }),
        repaymentsAPI.getMySchedule()
      ]);
      setStats(statsRes);
      setLoans(loansRes.loans || []);
      setRepayments(scheduleRes.repayments || []);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Failed to load borrower dashboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      dashboardAPI.getStats(),
      dashboardAPI.getMyLoans({ limit: 20 }),
      repaymentsAPI.getMySchedule()
    ])
      .then(([statsRes, loansRes, scheduleRes]) => {
        if (!active) return;
        setStats(statsRes);
        setLoans(loansRes.loans || []);
        setRepayments(scheduleRes.repayments || []);
      })
      .catch((err) => {
        if (active) setLoadError(getErrorMessage(err, 'Failed to load borrower dashboard'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateLoan = async (e) => {
    e.preventDefault();
    const numAmount = Number(formData.amount);
    const numTerm = Number(formData.repaymentTerm);
    const trimmedPurpose = formData.purpose.trim();

    if (!numAmount || numAmount < 2000 || numAmount > 100000) {
      setFormError('Loan amount must be between ₹2,000 and ₹1,00,000.');
      return;
    }
    if (!Number.isInteger(numTerm) || numTerm < 1 || numTerm > 36) {
      setFormError('Repayment term must be between 1 and 36 months.');
      return;
    }
    if (trimmedPurpose.length < 10) {
      setFormError('Please describe the loan purpose in at least 10 characters.');
      return;
    }

    setFormError('');
    setCreating(true);
    try {
      await loansAPI.create({
        amount: numAmount,
        repaymentTerm: numTerm,
        purpose: trimmedPurpose
      });
      showToast({
        title: 'Loan request created',
        description: 'Your loan request is now live in the marketplace.'
      });
      setFormData({ amount: '', repaymentTerm: '12', purpose: '' });
      setShowCreateForm(false);
      await loadDashboard();
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to submit loan request');
      setFormError(msg);
      showToast({ title: 'Could not create loan', description: msg, variant: 'error' });
    } finally {
      setCreating(false);
    }
  };

  const handlePayInstallment = async (repaymentId) => {
    setPayingId(repaymentId);
    try {
      const res = await repaymentsAPI.payInstallment(repaymentId);
      showToast({
        title: 'Installment paid',
        description: res.message || 'Repayment recorded successfully.'
      });
      await Promise.all([loadDashboard(), refreshUser()]);
    } catch (err) {
      showToast({
        title: 'Payment failed',
        description: getErrorMessage(err, 'Unable to record repayment'),
        variant: 'error'
      });
    } finally {
      setPayingId(null);
    }
  };

  return (
    <main className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">
            {t('dashboard.welcome')}, {user?.name}
          </h1>
          <p className="page-subtitle">{t('dashboard.subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((prev) => !prev)}
          aria-expanded={showCreateForm}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t('dashboard.requestLoan')}</span>
        </button>
      </div>

      {loadError && (
        <div role="alert" className="alert-error">
          <div className="flex items-center gap-2.5 text-rose-800 dark:text-rose-200 text-sm font-medium">
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <button type="button" onClick={loadDashboard} className="btn-danger shrink-0">
            {t('common.retry')}
          </button>
        </div>
      )}

      {loading ? (
        <div aria-label="Loading dashboard" aria-busy="true">
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="card p-5 space-y-3">
                <div className="skeleton-text w-2/3" />
                <div className="skeleton h-7 w-1/2" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mt-6" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card p-5 space-y-4">
                <div className="skeleton h-5 w-3/4" />
                <div className="skeleton h-16 w-full" />
                <div className="skeleton h-2.5 w-full rounded-full" />
              </div>
            ))}
          </div>
          <span className="sr-only">Loading dashboard…</span>
        </div>
      ) : (
        <>
          <section aria-label="Borrower statistics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              label="Total Borrowed"
              value={formatINR(stats?.totalBorrowed ?? 0)}
              icon={<Wallet className="w-5 h-5" aria-hidden="true" />}
              accent="emerald"
            />
            <StatCard
              label="Active Loans"
              value={stats?.activeLoans ?? 0}
              icon={<Target className="w-5 h-5" aria-hidden="true" />}
              accent="amber"
            />
            <StatCard
              label="Total Repaid"
              value={formatINR(stats?.totalRepaid ?? 0, { decimals: 2 })}
              helper={`${formatINR(stats?.outstandingAmount ?? 0, { decimals: 2 })} remaining`}
              icon={<TrendingUp className="w-5 h-5" aria-hidden="true" />}
              accent="sky"
            />
            <StatCard
              label="Trust Score"
              value={`${stats?.trustScore ?? user?.trustScore ?? 70}/100`}
              icon={<ShieldCheck className="w-5 h-5" aria-hidden="true" />}
              accent="emerald"
            />
            <StatCard
              label="Credit Score"
              value={`${stats?.creditScore ?? user?.creditScore ?? 650}`}
              icon={<Award className="w-5 h-5" aria-hidden="true" />}
              accent="slate"
            />
          </section>

          {showCreateForm && (
            <section aria-label="Create new loan request" className="card p-4 sm:p-6">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mb-4">
                Create New Loan Request
              </h2>
              <form onSubmit={handleCreateLoan} noValidate className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="loan-amount" className="field-label">
                      Loan Amount (₹2,000 – ₹1,00,000)
                    </label>
                    <input
                      id="loan-amount"
                      type="number"
                      inputMode="numeric"
                      min={2000}
                      max={100000}
                      step={500}
                      value={formData.amount}
                      onChange={(e) => setFormData((p) => ({ ...p, amount: e.target.value }))}
                      placeholder="e.g. 25000"
                      aria-invalid={formError ? true : undefined}
                      aria-describedby={formError ? 'loan-form-error' : 'loan-amount-hint'}
                      className={`input ${formError ? 'input-error' : ''}`}
                      required
                    />
                    {!formError && (
                      <p id="loan-amount-hint" className="field-hint">
                        Enter an amount between ₹2,000 and ₹1,00,000.
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="loan-term" className="field-label">
                      Repayment Term
                    </label>
                    <select
                      id="loan-term"
                      value={formData.repaymentTerm}
                      onChange={(e) => setFormData((p) => ({ ...p, repaymentTerm: e.target.value }))}
                      className="select"
                    >
                      <option value="6">6 months</option>
                      <option value="9">9 months</option>
                      <option value="12">12 months</option>
                      <option value="18">18 months</option>
                      <option value="24">24 months</option>
                      <option value="36">36 months</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="loan-purpose" className="field-label">
                    Loan Purpose (minimum 10 characters)
                  </label>
                  <textarea
                    id="loan-purpose"
                    rows={3}
                    value={formData.purpose}
                    onChange={(e) => setFormData((p) => ({ ...p, purpose: e.target.value }))}
                    placeholder="Describe how you will use the funds (e.g. Dairy farm equipment upgrade)"
                    aria-invalid={formError ? true : undefined}
                    aria-describedby={formError ? 'loan-form-error' : 'loan-purpose-hint'}
                    className={`textarea ${formError ? 'input-error' : ''}`}
                    required
                  />
                  {!formError && (
                    <p id="loan-purpose-hint" className="field-hint">
                      Describe the purpose in at least 10 characters.
                    </p>
                  )}
                </div>

                {formError && (
                  <p id="loan-form-error" role="alert" className="field-error">
                    {formError}
                  </p>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="btn-secondary"
                  >
                    {t('common.cancel')}
                  </button>
                  <button type="submit" disabled={creating} className="btn-primary">
                    {creating && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    <span>Submit Loan Request</span>
                  </button>
                </div>
              </form>
            </section>
          )}

          <section className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {t('dashboard.myLoans')}
            </h2>

            {loans.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {loans.map((loan) => (
                  <LoanCard key={loan.id || loan._id} loan={loan} isOwnLoan />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p className="text-base font-bold text-slate-900 dark:text-white">No loan requests yet</p>
                <p className="text-sm text-slate-700 dark:text-slate-200">
                  Create your first community loan request to start receiving funding slices.
                </p>
                <button type="button" onClick={() => setShowCreateForm(true)} className="btn-primary">
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{t('dashboard.requestLoan')}</span>
                </button>
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {t('dashboard.upcomingRepayments')}
            </h2>

            {repayments.length > 0 ? (
              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <caption className="sr-only">Upcoming repayment installments</caption>
                    <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 text-xs uppercase text-slate-700 dark:text-slate-200">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-semibold">Loan</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Installment</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Due Date</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Amount</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                        <th scope="col" className="px-4 py-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {repayments.map((rep) => {
                        const repId = rep.id || rep._id;
                        const isPaid = rep.status === 'PAID';
                        return (
                          <tr key={repId} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                              {rep.loanRequest?.purpose || 'Loan Installment'}
                            </td>
                            <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                              #{rep.installmentNumber}
                            </td>
                            <td className="px-4 py-3 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                              {new Date(rep.dueDate).toLocaleDateString('en-IN')}
                            </td>
                            <td className="px-4 py-3 font-bold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                              {formatINR(rep.amount, { decimals: 2 })}
                            </td>
                            <td className="px-4 py-3">
                              {isPaid ? (
                                <span className="badge bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200">
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  PAID
                                </span>
                              ) : (
                                <span className="badge bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200">
                                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                  PENDING
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {isPaid ? (
                                <span className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                  {rep.paidAt
                                    ? `Paid ${new Date(rep.paidAt).toLocaleDateString('en-IN')}`
                                    : 'Completed'}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={payingId === repId}
                                  onClick={() => handlePayInstallment(repId)}
                                  className="btn-primary !px-3 !py-1.5 !text-xs !min-h-[44px] whitespace-nowrap"
                                >
                                  {payingId === repId
                                    ? t('dashboard.paying')
                                    : t('dashboard.payNow')}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <Clock className="w-10 h-10 text-slate-500 dark:text-slate-400 mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No installments scheduled yet
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-200">
                  Your monthly repayment schedule appears automatically once a loan reaches 100%
                  funding.
                </p>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
};

export default BorrowerDashboard;
