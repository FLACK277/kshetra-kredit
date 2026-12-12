import React from 'react';
import { Link } from 'react-router-dom';

export const Footer = () => {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-700 dark:text-slate-200">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-800 dark:text-slate-200">Kshetra Kredit</span>
          <span>— Community P2P Micro-Lending in INR</span>
        </div>
        <div className="flex items-center gap-5">
          <Link to="/marketplace" className="hover:text-emerald-600 dark:hover:text-emerald-400">
            Marketplace
          </Link>
          <Link to="/slices" className="hover:text-emerald-600 dark:hover:text-emerald-400">
            Slices
          </Link>
          <Link to="/login" className="hover:text-emerald-600 dark:hover:text-emerald-400">
            Sign In
          </Link>
        </div>
      </div>
    </footer>
  );
};
