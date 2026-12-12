import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const NotFound = () => {
  return (
    <main className="min-h-[60vh] flex items-center justify-center px-4 py-12 sm:py-16">
      <div className="text-center max-w-md space-y-4">
        <p className="text-5xl sm:text-6xl font-extrabold text-emerald-700 dark:text-emerald-300">404</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Page not found
        </h1>
        <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link to="/" className="btn-primary">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
      </div>
    </main>
  );
};

export default NotFound;
