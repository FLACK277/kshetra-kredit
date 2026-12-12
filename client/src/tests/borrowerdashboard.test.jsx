import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
import { I18nProvider } from '../contexts/I18nContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AuthProvider } from '../contexts/AuthContext';
import { AppRoutes } from '../App';
import { authAPI, loansAPI, dashboardAPI, repaymentsAPI } from '../lib/api';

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

function renderAt(initialRoute = '/dashboard') {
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

const borrowerUser = {
  id: 'b1',
  name: 'Ram Singh',
  email: 'borrower@demo.com',
  role: 'BORROWER',
  trustScore: 86,
  creditScore: 760
};

const stats = {
  totalBorrowed: 12000,
  activeLoans: 1,
  totalRepaid: 0,
  outstandingAmount: 12480,
  trustScore: 86,
  creditScore: 760
};

function setupBorrower() {
  window.localStorage.setItem('kk_token', 'borrower-jwt');
  window.localStorage.setItem('kk_user', JSON.stringify(borrowerUser));
  authAPI.getMe.mockResolvedValue({ user: borrowerUser });
}

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  document.documentElement.className = '';
});

describe('BorrowerDashboard', () => {
  test('shows empty loans and empty schedule states when none exist', async () => {
    setupBorrower();
    dashboardAPI.getStats.mockResolvedValue({ ...stats, totalBorrowed: 0, activeLoans: 0 });
    dashboardAPI.getMyLoans.mockResolvedValue({ loans: [] });
    repaymentsAPI.getMySchedule.mockResolvedValue({ repayments: [] });

    renderAt('/dashboard');

    expect(await screen.findByText(/No loan requests yet/i)).toBeInTheDocument();
    expect(screen.getByText(/No installments scheduled yet/i)).toBeInTheDocument();
  });

  test('shows error banner with "Try Again" and retry re-calls the dashboard APIs', async () => {
    const user = userEvent.setup();
    setupBorrower();
    dashboardAPI.getStats.mockRejectedValueOnce(new Error('boom'));
    dashboardAPI.getMyLoans.mockResolvedValue({ loans: [] });
    repaymentsAPI.getMySchedule.mockResolvedValue({ repayments: [] });

    renderAt('/dashboard');

    const retryBtn = await screen.findByRole('button', { name: /Try Again/i });
    expect(retryBtn).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/Failed to load borrower dashboard|boom/i);

    // Subsequent calls (retry) succeed
    dashboardAPI.getStats.mockResolvedValue(stats);
    dashboardAPI.getMyLoans.mockResolvedValue({ loans: [] });
    repaymentsAPI.getMySchedule.mockResolvedValue({ repayments: [] });

    await user.click(retryBtn);

    await waitFor(() => {
      expect(dashboardAPI.getStats).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText(/No loan requests yet/i)).toBeInTheDocument();
  });

  test('create loan: amount below ₹2,000 shows alert and does not call loansAPI.create', async () => {
    const user = userEvent.setup();
    setupBorrower();
    dashboardAPI.getStats.mockResolvedValue(stats);
    dashboardAPI.getMyLoans.mockResolvedValue({ loans: [] });
    repaymentsAPI.getMySchedule.mockResolvedValue({ repayments: [] });

    renderAt('/dashboard');
    await screen.findByText(/No loan requests yet/i);

    const [toggle] = screen.getAllByRole('button', { name: /Request New Loan/i });
    await user.click(toggle);
    await user.type(screen.getByLabelText(/Loan Amount/i), '1500');
    await user.type(screen.getByLabelText(/Loan Purpose/i), 'Organic vegetable greenhouse tools');
    await user.click(screen.getByRole('button', { name: /Submit Loan Request/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/between ₹2,000 and ₹1,00,000/i);
    expect(loansAPI.create).not.toHaveBeenCalled();
  });

  test('create loan: amount above ₹1,00,000 shows alert and does not call loansAPI.create', async () => {
    const user = userEvent.setup();
    setupBorrower();
    dashboardAPI.getStats.mockResolvedValue(stats);
    dashboardAPI.getMyLoans.mockResolvedValue({ loans: [] });
    repaymentsAPI.getMySchedule.mockResolvedValue({ repayments: [] });

    renderAt('/dashboard');
    await screen.findByText(/No loan requests yet/i);

    const [toggle] = screen.getAllByRole('button', { name: /Request New Loan/i });
    await user.click(toggle);
    await user.type(screen.getByLabelText(/Loan Amount/i), '200000');
    await user.type(screen.getByLabelText(/Loan Purpose/i), 'Organic vegetable greenhouse tools');
    await user.click(screen.getByRole('button', { name: /Submit Loan Request/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/between ₹2,000 and ₹1,00,000/i);
    expect(loansAPI.create).not.toHaveBeenCalled();
  });

  test('create loan: purpose under 10 chars shows alert and does not call loansAPI.create', async () => {
    const user = userEvent.setup();
    setupBorrower();
    dashboardAPI.getStats.mockResolvedValue(stats);
    dashboardAPI.getMyLoans.mockResolvedValue({ loans: [] });
    repaymentsAPI.getMySchedule.mockResolvedValue({ repayments: [] });

    renderAt('/dashboard');
    await screen.findByText(/No loan requests yet/i);

    const [toggle] = screen.getAllByRole('button', { name: /Request New Loan/i });
    await user.click(toggle);
    await user.type(screen.getByLabelText(/Loan Amount/i), '15000');
    await user.type(screen.getByLabelText(/Loan Purpose/i), 'short');
    await user.click(screen.getByRole('button', { name: /Submit Loan Request/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/at least 10 characters/i);
    expect(loansAPI.create).not.toHaveBeenCalled();
  });

  test('repayment table: PAID row shows paid date and no pay button; PENDING row pay calls payInstallment', async () => {
    const user = userEvent.setup();
    setupBorrower();
    const paidDate = new Date('2026-01-15T00:00:00.000Z');
    dashboardAPI.getStats.mockResolvedValue(stats);
    dashboardAPI.getMyLoans.mockResolvedValue({ loans: [] });
    repaymentsAPI.getMySchedule.mockResolvedValue({
      repayments: [
        {
          id: 'rep-paid',
          installmentNumber: 1,
          amount: 2080,
          dueDate: new Date().toISOString(),
          status: 'PAID',
          paidAt: paidDate.toISOString(),
          loanRequest: { purpose: 'Solar Pump Maintenance' }
        },
        {
          id: 'rep-pending',
          installmentNumber: 2,
          amount: 2080,
          dueDate: new Date().toISOString(),
          status: 'PENDING',
          loanRequest: { purpose: 'Solar Pump Maintenance' }
        }
      ]
    });
    repaymentsAPI.payInstallment.mockResolvedValue({ message: 'Installment paid successfully' });

    renderAt('/dashboard');

    await waitFor(() => {
      expect(screen.getByText(/Paid .*2026/)).toBeInTheDocument();
    });

    // Only one Pay Installment button (for the pending row)
    const payButtons = screen.getAllByRole('button', { name: /Pay Installment/i });
    expect(payButtons).toHaveLength(1);

    await user.click(payButtons[0]);

    await waitFor(() => {
      expect(repaymentsAPI.payInstallment).toHaveBeenCalledWith('rep-pending');
    });
  });

  test('pay installment API failure shows error toast and keeps list unchanged', async () => {
    const user = userEvent.setup();
    setupBorrower();
    dashboardAPI.getStats.mockResolvedValue(stats);
    dashboardAPI.getMyLoans.mockResolvedValue({ loans: [] });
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
    repaymentsAPI.payInstallment.mockRejectedValue(new Error('Network down'));

    renderAt('/dashboard');

    await user.click(await screen.findByRole('button', { name: /Pay Installment/i }));

    expect(await screen.findByText(/Payment failed/i)).toBeInTheDocument();
    // The pending row is still there (no data change on failure)
    expect(screen.getByRole('button', { name: /Pay Installment/i })).toBeInTheDocument();
  });
});
