import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { getErrorMessage } from '../lib/api';

const Login = () => {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login(trimmedEmail, password);
      navigate(loggedInUser.role === 'BORROWER' ? '/dashboard' : '/marketplace');
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl">
        <div className="hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 text-white">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-2xl flex items-center justify-center shadow">
              K
            </div>
            <h2 className="mt-6 text-3xl font-extrabold">{t('nav.brand')}</h2>
            <p className="mt-3 text-emerald-100 leading-relaxed">
              Empowering rural borrowers and community lenders through transparent, slice-based P2P
              micro-lending.
            </p>
          </div>
          <ul className="space-y-3 text-sm text-emerald-100">
            <li>• Trust & Credit score transparency</li>
            <li>• Slice funding starting at ₹100</li>
            <li>• Automated monthly repayment schedules</li>
          </ul>
        </div>

        <div className="p-6 sm:p-10 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {t('auth.loginTitle')}
            </h1>
            <p className="mt-1 text-sm sm:text-base text-slate-700 dark:text-slate-200">
              {t('auth.loginSubtitle')}
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="login-email" className="field-label">
                {t('auth.email')}
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'login-error' : undefined}
                  className={`input pl-10 ${error ? 'input-error' : ''}`}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="field-label">
                {t('auth.password')}
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'login-error' : undefined}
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
            </div>

            {error && (
              <p id="login-error" role="alert" className="field-error">
                {error}
              </p>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>{t('auth.signingIn')}</span>
                </>
              ) : (
                <span>{t('auth.signInBtn')}</span>
              )}
            </button>
          </form>

          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs sm:text-sm font-medium text-center text-slate-700 dark:text-slate-200">
              {t('auth.demoAccounts')} (password: <code className="font-mono">password123</code>)
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEmail('borrower@demo.com');
                  setPassword('password123');
                  setError('');
                }}
                className="btn-secondary !text-xs"
              >
                {t('auth.demoBorrower')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('lender@demo.com');
                  setPassword('password123');
                  setError('');
                }}
                className="btn-secondary !text-xs"
              >
                {t('auth.demoLender')}
              </button>
            </div>
          </div>

          <p className="text-center text-sm text-slate-700 dark:text-slate-200">
            {t('auth.noAccount')}{' '}
            <Link
              to="/register"
              className="font-semibold text-emerald-700 dark:text-emerald-300 hover:underline"
            >
              {t('nav.register')}
            </Link>
          </p>

          <p className="text-center">
            <Link
              to="/"
              className="inline-flex items-center min-h-[44px] text-sm font-medium text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white"
            >
              ← {t('common.backHome')}
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
};

export default Login;
