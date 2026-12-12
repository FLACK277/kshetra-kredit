function generateRepaymentSchedule(loanRequest) {
  const principal = Number(loanRequest.amount);
  const term = Number(loanRequest.repaymentTerm);
  const annualRate = Number(loanRequest.interestRate ?? 8);

  const totalPayable =
    Math.round(principal * (1 + (annualRate / 100) * (term / 12)) * 100) / 100;
  const baseInstallment = Math.floor((totalPayable / term) * 100) / 100;

  const baseDate = new Date();
  const installments = [];

  for (let i = 1; i <= term; i += 1) {
    const installmentAmount =
      i === term
        ? Math.round((totalPayable - baseInstallment * (term - 1)) * 100) / 100
        : baseInstallment;

    const dueDate = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth() + i,
      baseDate.getDate()
    );

    installments.push({
      loanRequest: loanRequest._id,
      borrower: loanRequest.borrower,
      installmentNumber: i,
      amount: installmentAmount,
      dueDate,
      status: 'PENDING'
    });
  }

  return {
    totalPayable,
    installments
  };
}

module.exports = { generateRepaymentSchedule };
