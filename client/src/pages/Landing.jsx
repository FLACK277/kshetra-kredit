import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  Layers,
  CalendarCheck2
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useAuth } from '../contexts/AuthContext';

const Landing = () => {
  const { t } = useI18n();
  const { user } = useAuth();

  const stats = [
    { label: t('landing.stats.loansFunded'), value: '₹2Cr+' },
    { label: t('landing.stats.activeBorrowers'), value: '1,200+' },
    { label: t('landing.stats.annualReturn'), value: '8% p.a.' },
    { label: t('landing.stats.minSlice'), value: '₹100' }
  ];

  const features = [
    {
      icon: TrendingUp,
      title: t('landing.features.returns.title'),
      desc: t('landing.features.returns.desc')
    },
    {
      icon: ShieldCheck,
      title: t('landing.features.trust.title'),
      desc: t('landing.features.trust.desc')
    },
    {
      icon: Layers,
      title: t('landing.features.slices.title'),
      desc: t('landing.features.slices.desc')
    },
    {
      icon: CalendarCheck2,
      title: t('landing.features.schedules.title'),
      desc: t('landing.features.schedules.desc')
    }
  ];

  const borrowerSteps = t('landing.borrowers.steps', { returnObjects: true }) || [];
  const lenderSteps = t('landing.lenders.steps', { returnObjects: true }) || [];

  return (
    <main>
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 text-center">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white/15 text-emerald-100 border border-white/20">
            {t('landing.badge')}
          </span>

          <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            {t('landing.heroTitle')}{' '}
            <span className="inline-block bg-amber-400 text-slate-950 px-3 py-1 rounded-xl">
              {t('landing.heroHighlight')}
            </span>
          </h1>

          <p className="mt-6 max-w-2xl mx-auto text-lg sm:text-xl text-emerald-50/90 leading-relaxed">
            {t('landing.heroSubtitle')}
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            {user ? (
              <Link
                to={user.role === 'BORROWER' ? '/dashboard' : '/marketplace'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base shadow-lg transition-colors"
              >
                <span>
                  {user.role === 'BORROWER' ? t('nav.dashboard') : t('nav.marketplace')}
                </span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register?role=borrower"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base shadow-lg transition-colors"
                >
                  <span>{t('landing.needLoan')}</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </Link>
                <Link
                  to="/register?role=lender"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl border-2 border-white/80 text-white hover:bg-white hover:text-slate-900 font-bold text-base transition-colors"
                >
                  <span>{t('landing.wantInvest')}</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </Link>
              </>
            )}

            <Link
              to="/marketplace"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-base transition-colors"
            >
              {t('landing.browseMarketplace')}
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {stats.map((item) => (
            <div key={item.label}>
              <p className="text-3xl sm:text-4xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {item.value}
              </p>
              <p className="mt-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t('landing.featuresTitle')}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-700 dark:text-slate-200">
            {t('landing.featuresSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="card card-hover p-6">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{feat.title}</h3>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-slate-100/70 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-center text-slate-900 dark:text-white mb-10 sm:mb-12">
            {t('landing.howItWorksTitle')}
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8">
            <div className="card p-6 sm:p-8 space-y-6">
              <h3 className="text-lg sm:text-xl font-extrabold text-amber-700 dark:text-amber-300">
                {t('landing.borrowers.title')}
              </h3>
              <ol className="space-y-4">
                {Array.isArray(borrowerSteps) &&
                  borrowerSteps.map((step, idx) => (
                    <li key={step} className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="text-sm sm:text-base text-slate-800 dark:text-slate-100">
                        {step}
                      </span>
                    </li>
                  ))}
              </ol>
              <Link
                to="/register?role=borrower"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm"
              >
                <span>{t('landing.borrowers.cta')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="card p-6 sm:p-8 space-y-6">
              <h3 className="text-lg sm:text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                {t('landing.lenders.title')}
              </h3>
              <ol className="space-y-4">
                {Array.isArray(lenderSteps) &&
                  lenderSteps.map((step, idx) => (
                    <li key={step} className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="text-sm sm:text-base text-slate-800 dark:text-slate-100">
                        {step}
                      </span>
                    </li>
                  ))}
              </ol>
              <Link
                to="/register?role=lender"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
              >
                <span>{t('landing.lenders.cta')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Landing;
