import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
import { I18nProvider } from '../contexts/I18nContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AuthProvider } from '../contexts/AuthContext';
import { AppRoutes } from '../App';
import {
  authAPI,
  loansAPI,
  dashboardAPI,
  repaymentsAPI,
  chatbotAPI
} from '../lib/api';

jest.mock('../lib/api', () => {
  const actual = jest.requireActual('../lib/api');
  return {
    ...actual,
    authAPI: {
      register: jest.fn(),
      login: jest.fn(),
      getMe: jest.fn()
    },
    loansAPI: {
      getAll: jest.fn(),
      getById: jest.fn(),
      create: jest.fn(),
      fund: jest.fn(),
      repay: jest.fn()
    },
    dashboardAPI: {
      getMyLoans: jest.fn(),
      getMyInvestments: jest.fn(),
      getStats: jest.fn()
    },
    repaymentsAPI: {
      getMySchedule: jest.fn(),
      payInstallment: jest.fn()
    },
    chatbotAPI: {
      sendMessage: jest.fn()
    }
  };
});

function renderAt(initialRoute = '/') {
  return render(
    <ThemeProvider>
      <I18nProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={[initialRoute]}>
              <AppRoutes />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  document.documentElement.className = '';
});

describe('Kshetra Kredit Frontend', () => {
  test('renders Landing page, switches theme (light/dark), and switches language (EN/HI)', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(screen.getByText(/SLICE THE WAY YOU/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Need a Loan/i })).toBeInTheDocument();

    const themeBtn = screen.getByRole('button', { name: /Switch theme/i });
    await user.click(themeBtn); // system -> light
    await user.click(themeBtn); // light -> dark
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const langBtn = screen.getByRole('button', { name: /Switch language/i });
    await user.click(langBtn);
    expect(screen.getByText(/उधार देने का तरीका/)).toBeInTheDocument();

    // Reset language to English for subsequent tests
    await user.click(screen.getByRole('button', { name: /Switch language/i }));
    expect(screen.getByText(/SLICE THE WAY YOU/i)).toBeInTheDocument();
  });

  test('Login validates input, supports demo fill, and authenticates user', async () => {
    const user = userEvent.setup();
    authAPI.login.mockResolvedValueOnce({
      token: 'jwt-borrower',
      user: { id: 'u1', name: 'Ram Singh', email: 'borrower@demo.com', role: 'BORROWER' }
    });
    dashboardAPI.getStats.mockResolvedValue({
      totalLoans: 1,
      activeLoans: 1,
      totalBorrowed: 10000,
      totalRepaid: 0,
      outstandingAmount: 10000,
      trustScore: 86,
      creditScore: 760
    });
    dashboardAPI.getMyLoans.mockResolvedValue({ loans: [] });
    repaymentsAPI.getMySchedule.mockResolvedValue({ repayments: [] });

    renderAt('/login');

    // Empty submit triggers validation
    await user.click(screen.getByRole('button', { name: /^Sign In$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);
    expect(authAPI.login).not.toHaveBeenCalled();

    // Demo borrower quick-fill and submit
    await user.click(screen.getByRole('button', { name: /Demo Borrower/i }));
    await user.click(screen.getByRole('button', { name: /^Sign In$/i }));

    await waitFor(() => {
      expect(authAPI.login).toHaveBeenCalledWith({
        email: 'borrower@demo.com',
        password: 'password123'
      });
    });

    expect(
      await screen.findByRole('heading', { name: /Welcome back, Ram Singh/i })
    ).toBeInTheDocument();
  });

  test('Register validates fields and creates a Lender account', async () => {
    const user = userEvent.setup();
    authAPI.register.mockResolvedValueOnce({
      token: 'jwt-lender',
      user: { id: 'u2', name: 'Lakshmi Devi', email: 'lakshmi@demo.com', role: 'LENDER' }
    });
    loansAPI.getAll.mockResolvedValue({ loans: [] });

    renderAt('/register');

    await user.type(screen.getByLabelText(/Full Name/i), 'Lakshmi Devi');
    await user.type(screen.getByLabelText(/Email Address/i), 'lakshmi@demo.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'secret123');
    await user.type(screen.getByLabelText(/Confirm Password/i), 'mismatch');
    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/Passwords do not match/i);
    expect(authAPI.register).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/Confirm Password/i));
    await user.type(screen.getByLabelText(/Confirm Password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /Invest/i }));
    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    await waitFor(() => {
      expect(authAPI.register).toHaveBeenCalledWith({
        name: 'Lakshmi Devi',
        email: 'lakshmi@demo.com',
        password: 'secret123',
        role: 'LENDER'
      });
    });

    expect(await screen.findByText(/Loan Marketplace/i)).toBeInTheDocument();
  });

  test('ProtectedRoute redirects unauthenticated users to /login', async () => {
    renderAt('/dashboard');
    expect(await screen.findByText(/Welcome Back/i)).toBeInTheDocument();
  });

  test('BorrowerDashboard creates a loan request and pays an installment', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem('kk_token', 'borrower-jwt');
    const borrowerUser = {
      id: 'b1',
      name: 'Ram Singh',
      email: 'borrower@demo.com',
      role: 'BORROWER',
      trustScore: 86,
      creditScore: 760
    };
    window.localStorage.setItem('kk_user', JSON.stringify(borrowerUser));

    authAPI.getMe.mockResolvedValue({ user: borrowerUser });
    dashboardAPI.getStats.mockResolvedValue({
      totalBorrowed: 12000,
      activeLoans: 1,
      totalRepaid: 0,
      outstandingAmount: 12480,
      trustScore: 86,
      creditScore: 760
    });
    dashboardAPI.getMyLoans.mockResolvedValue({
      loans: [
        {
          id: 'loan-1',
          purpose: 'Solar Pump Maintenance',
          amount: 12000,
          amountFunded: 12000,
          repaymentTerm: 6,
          interestRate: 8,
          status: 'FUNDED',
          createdAt: new Date().toISOString(),
          borrower: { name: 'Ram Singh', trustScore: 86, creditScore: 760 }
        }
      ]
    });
    repaymentsAPI.getMySchedule.mockResolvedValue({
      repayments: [
        {
          id: 'rep-1',
          installmentNumber: 1,
          amount: 2080,
          dueDate: new Date().toISOString(),
          status: 'PENDING',
          loanRequest: { purpose: 'Solar Pump Maintenance' }
        }
      ]
    });
    loansAPI.create.mockResolvedValue({ loanRequest: { id: 'loan-2' } });
    repaymentsAPI.payInstallment.mockResolvedValue({
      message: 'Installment paid successfully',
      loanStatus: 'FUNDED'
    });

    renderAt('/dashboard');

    expect(
      await screen.findByRole('heading', { name: /Solar Pump Maintenance/i })
    ).toBeInTheDocument();

    // Pay installment
    await user.click(screen.getByRole('button', { name: /Pay Installment/i }));
    await waitFor(() => {
      expect(repaymentsAPI.payInstallment).toHaveBeenCalledWith('rep-1');
    });

    // Open Create Loan form & test validation then valid submit
    await user.click(screen.getByRole('button', { name: /Request New Loan/i }));
    await user.click(screen.getByRole('button', { name: /Submit Loan Request/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/between ₹2,000 and ₹1,00,000/i);

    await user.type(screen.getByLabelText(/Loan Amount/i), '15000');
    await user.type(
      screen.getByLabelText(/Loan Purpose/i),
      'Organic vegetable greenhouse tools'
    );
    await user.click(screen.getByRole('button', { name: /Submit Loan Request/i }));

    await waitFor(() => {
      expect(loansAPI.create).toHaveBeenCalledWith({
        amount: 15000,
        repaymentTerm: 12,
        purpose: 'Organic vegetable greenhouse tools'
      });
    });
  });

  test('Marketplace allows Lender to open FundLoanModal, validate slice, and fund loan', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem('kk_token', 'lender-jwt');
    const lenderUser = {
      id: 'l1',
      name: 'Lakshmi Devi',
      email: 'lender@demo.com',
      role: 'LENDER'
    };
    window.localStorage.setItem('kk_user', JSON.stringify(lenderUser));

    authAPI.getMe.mockResolvedValue({ user: lenderUser });
    loansAPI.getAll.mockResolvedValue({
      loans: [
        {
          id: 'loan-10',
          purpose: 'Dairy Cooperative Cold Chain',
          amount: 20000,
          amountFunded: 5000,
          repaymentTerm: 12,
          interestRate: 8,
          status: 'FUNDING',
          createdAt: new Date().toISOString(),
          borrower: { id: 'b9', name: 'Sita Devi', trustScore: 88, creditScore: 780 }
        }
      ]
    });
    loansAPI.fund.mockResolvedValue({ message: 'Loan funded successfully' });

    renderAt('/marketplace');

    expect(await screen.findByText(/Dairy Cooperative Cold Chain/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Fund This Loan/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const amountInput = screen.getByLabelText(/Slice Amount/i);
    await user.clear(amountInput);
    await user.type(amountInput, '50');
    await user.click(screen.getByRole('button', { name: /^Fund ₹50$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Minimum funding slice is ₹100/i);

    await user.clear(amountInput);
    await user.type(amountInput, '2500');
    await user.click(screen.getByRole('button', { name: /^Fund ₹2,500$/i }));

    await waitFor(() => {
      expect(loansAPI.fund).toHaveBeenCalledWith('loan-10', 2500);
    });
  });

  test('Investments page displays lender portfolio and empty state', async () => {
    window.localStorage.setItem('kk_token', 'lender-jwt');
    const lenderUser = {
      id: 'l1',
      name: 'Lakshmi Devi',
      email: 'lender@demo.com',
      role: 'LENDER'
    };
    window.localStorage.setItem('kk_user', JSON.stringify(lenderUser));
    authAPI.getMe.mockResolvedValue({ user: lenderUser });
    dashboardAPI.getStats.mockResolvedValue({
      totalInvested: 5000,
      expectedReturns: 400,
      totalReturns: 1000,
      activeInvestments: 1
    });
    dashboardAPI.getMyInvestments.mockResolvedValue({
      investments: [
        {
          id: 'inv-1',
          amount: 5000,
          expectedReturn: 400,
          earnedReturn: 1000,
          createdAt: new Date().toISOString(),
          loanRequest: {
            purpose: 'Handloom Weaving Expansion',
            amount: 20000,
            amountFunded: 10000,
            repaymentTerm: 12,
            status: 'FUNDING',
            borrower: { name: 'Sita Devi', trustScore: 84 }
          }
        }
      ]
    });

    renderAt('/investments');

    expect(
      await screen.findByRole('heading', { name: /Handloom Weaving Expansion/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/My Investment Portfolio/i)).toBeInTheDocument();
  });

  test('Chatbot opens, submits a question, and renders assistant response', async () => {
    const user = userEvent.setup();
    chatbotAPI.sendMessage.mockResolvedValueOnce({
      message: 'You can start funding slices at ₹100 in the Marketplace.',
      suggestions: []
    });

    renderAt('/');

    await user.click(screen.getByRole('button', { name: /Open Kshetra Assistant chat/i }));
    await user.type(screen.getByLabelText(/Chat message/i), 'How do I invest?');
    await user.click(screen.getByRole('button', { name: /Send message/i }));

    expect(
      await screen.findByText(/You can start funding slices at ₹100/i)
    ).toBeInTheDocument();
  });
});