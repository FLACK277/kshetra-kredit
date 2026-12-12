import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User as UserIcon, UserCheck, TrendingUp, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { getErrorMessage } from '../lib/api';

const Register = () => {
  const { register } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [role, setRole] = useState(() =>
    searchParams.get('role') === 'lender' ? 'LENDER' : 'BORROWER'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const user = await register(trimmedName, trimmedEmail, password, role);
      navigate(user.role === 'BORROWER' ? '/dashboard' : '/marketplace');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to create account'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl">
        <div className="hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-amber-500 via-amber-600 to-emerald-800 text-white">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-white text-emerald-800 font-extrabold text-2xl flex items-center justify-center shadow">
              K
            </div>
            <h2 className="mt-6 text-3xl font-extrabold">Join {t('nav.brand')}</h2>
            <p className="mt-3 text-amber-50/90 leading-relaxed">
              Create your Borrower or Community Lender account in under a minute and start
              participating in transparent rural micro-credit.
            </p>
          </div>
          <ul className="space-y-3 text-sm text-amber-50">
            <li>• Borrow ₹2,000 to ₹1,00,000 for productive needs</li>
            <li>• Invest slices starting at ₹100</li>
            <li>• Earn 8% p.a. transparent returns</li>
          </ul>
        </div>

        <div className="p-6 sm:p-10 space-y-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {t('auth.registerTitle')}
            </h1>
            <p className="mt-1 text-sm sm:text-base text-slate-700 dark:text-slate-200">
              {t('auth.registerSubtitle')}
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <fieldset>
              <legend className="field-label">
                {t('auth.iWantTo')}
              </legend>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('BORROWER')}
                  aria-pressed={role === 'BORROWER'}
                  className={`flex flex-col items-center p-3.5 rounded-xl border-2 text-center transition-colors ${
                    role === 'BORROWER'
                      ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <UserCheck className="w-5 h-5 mb-1" aria-hidden="true" />
                  <span className="text-sm font-bold">{t('auth.borrowerRole')}</span>
                  <span className="text-[11px] opacity-80">{t('auth.borrowerDesc')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('LENDER')}
                  aria-pressed={role === 'LENDER'}
                  className={`flex flex-col items-center p-3.5 rounded-xl border-2 text-center transition-colors ${
                    role === 'LENDER'
                      ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <TrendingUp className="w-5 h-5 mb-1" aria-hidden="true" />
                  <span className="text-sm font-bold">{t('auth.lenderRole')}</span>
                  <span className="text-[11px] opacity-80">{t('auth.lenderDesc')}</span>
                </button>
              </div>
            </fieldset>

            <div>
              <label htmlFor="reg-name" className="field-label">
                {t('auth.name')}
              </label>
              <div className="relative">
                <UserIcon
                  className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'register-error' : undefined}
                  className={`input pl-10 ${error ? 'input-error' : ''}`}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="field-label">
                {t('auth.email')}
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'register-error' : undefined}
                  className={`input pl-10 ${error ? 'input-error' : ''}`}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="field-label">
                {t('auth.password')}
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'register-error' : 'reg-password-hint'}
                  className={`input pl-10 pr-12 ${error ? 'input-error' : ''}`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 p-2.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white min-w-[44px] min-h-[44px] inline-flex items-center justify-center"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {!error && (
                <p id="reg-password-hint" className="field-hint">
                  Use at least 6 characters.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-confirm-password" className="field-label">
                {t('auth.confirmPassword')}
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="reg-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'register-error' : undefined}
                  className={`input pl-10 ${error ? 'input-error' : ''}`}
                  required
                />
              </div>
            </div>

            {error && (
              <p id="register-error" role="alert" className="field-error">
                {error}
              </p>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>{t('auth.creatingAccount')}</span>
                </>
              ) : (
                <span>{t('auth.registerBtn')}</span>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-slate-700 dark:text-slate-200">
            {t('auth.haveAccount')}{' '}
            <Link
              to="/login"
              className="font-semibold text-emerald-700 dark:text-emerald-300 hover:underline"
            >
              {t('nav.login')}
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
};

export default Register;
