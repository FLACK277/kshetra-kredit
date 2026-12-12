import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FundLoanModal } from '../components/FundLoanModal';

// FundLoanModal consumes no context (only formatINR from lib/api), so it is
// rendered directly with no providers. remaining = 20000 - 5000 = 15000.
const baseLoan = {
  id: 'loan-10',
  purpose: 'Dairy Cooperative Cold Chain',
  amount: 20000,
  amountFunded: 5000,
  repaymentTerm: 12,
  interestRate: 8,
  borrower: { name: 'Sita Devi' }
};

function renderModal({
  loan = baseLoan,
  isOpen = true,
  onClose = jest.fn(),
  onConfirm = jest.fn().mockResolvedValue(undefined)
} = {}) {
  render(<FundLoanModal loan={loan} isOpen={isOpen} onClose={onClose} onConfirm={onConfirm} />);
  return { onClose, onConfirm };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('FundLoanModal', () => {
  test('renders no dialog when loan is null', () => {
    const { container } = render(
      <FundLoanModal loan={null} isOpen={true} onClose={jest.fn()} onConfirm={jest.fn()} />
    );
    expect(container.firstChild).toBeNull();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('renders no dialog when isOpen is false', () => {
    renderModal({ isOpen: false });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText(/Fund This Loan/i)).not.toBeInTheDocument();
  });

  test('renders dialog with remaining amount and default slice of ₹1,000', () => {
    renderModal();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Remaining:\s*₹15,000/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Slice Amount \(INR\)/i)).toHaveValue(1000);
  });

  test('slice below ₹100 shows inline error and does not call onConfirm', async () => {
    const user = userEvent.setup();
    const { onConfirm, onClose } = renderModal();
    const input = screen.getByLabelText(/Slice Amount/i);

    await user.clear(input);
    await user.type(input, '50');
    await user.click(screen.getByRole('button', { name: /^Fund ₹50$/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Minimum funding slice is ₹100.');
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  test('slice exceeding remaining shows max error and blocks submit', async () => {
    const user = userEvent.setup();
    const { onConfirm, onClose } = renderModal();
    const input = screen.getByLabelText(/Slice Amount/i);

    await user.clear(input);
    await user.type(input, '20000');
    await user.click(screen.getByRole('button', { name: /^Fund ₹20,000$/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Maximum remaining funding needed is ₹15,000.');
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  test('preset buttons set the amount (₹500 / ₹1,000 / ₹2,500 / Max)', async () => {
    const user = userEvent.setup();
    renderModal();
    const input = screen.getByLabelText(/Slice Amount/i);

    const presets = [
      [/^₹500$/i, 500],
      [/^₹1,000$/i, 1000],
      [/^₹2,500$/i, 2500],
      [/^Max \(₹15,000\)$/i, 15000]
    ];

    for (const [name, value] of presets) {
      await user.click(screen.getByRole('button', { name }));
      expect(input).toHaveValue(value);
    }
  });

  test('slider updates amount and reflects typed amount', async () => {
    const user = userEvent.setup();
    renderModal();
    const input = screen.getByLabelText(/Slice Amount/i);
    const slider = screen.getByRole('slider', { name: /Funding slice slider/i });

    fireEvent.change(slider, { target: { value: '2500' } });
    expect(input).toHaveValue(2500);
    expect(slider.value).toBe('2500');

    await user.clear(input);
    await user.type(input, '500');
    expect(slider.value).toBe('500');
  });

  test('Escape key calls onClose', async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('Close (X) button calls onClose', async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();

    await user.click(screen.getByRole('button', { name: /Close modal/i }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('Cancel button calls onClose', async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();

    await user.click(screen.getByRole('button', { name: /^Cancel$/i }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('successful submit calls onConfirm with (loanId, amount) and closes', async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn().mockResolvedValue(undefined);
    const { onClose } = renderModal({ onConfirm });
    const input = screen.getByLabelText(/Slice Amount/i);

    await user.clear(input);
    await user.type(input, '2500');
    await user.click(screen.getByRole('button', { name: /^Fund ₹2,500$/i }));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith('loan-10', 2500);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('successful submit falls back to loan._id when loan.id is absent', async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn().mockResolvedValue(undefined);
    renderModal({ loan: { ...baseLoan, id: undefined, _id: 'loan-99' }, onConfirm });

    // Default amount is ₹1,000 for this loan.
    await user.click(screen.getByRole('button', { name: /^Fund ₹1,000$/i }));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith('loan-99', 1000);
    });
  });

  test('onConfirm rejection with API message is displayed and modal stays open', async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn().mockRejectedValue({
      response: { data: { message: 'Insufficient lender balance.' } }
    });
    const { onClose } = renderModal({ onConfirm });
    const input = screen.getByLabelText(/Slice Amount/i);

    await user.clear(input);
    await user.type(input, '2500');
    await user.click(screen.getByRole('button', { name: /^Fund ₹2,500$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Insufficient lender balance.');
    expect(onClose).not.toHaveBeenCalled();
  });

  test('onConfirm rejection with plain Error shows err.message', async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn().mockRejectedValue(new Error('Network boom'));
    renderModal({ onConfirm });

    await user.click(screen.getByRole('button', { name: /^Fund ₹1,000$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Network boom');
  });

  test('backdrop click (when not submitting) closes the modal', async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();

    await user.click(screen.getByRole('presentation'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
