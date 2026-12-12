const { generateRepaymentSchedule } = require('./src/utils/repaymentSchedule');

const cases = [
  { amount: 2000, repaymentTerm: 1, interestRate: 8 },
  { amount: 2000, repaymentTerm: 2, interestRate: 8 },
  { amount: 50000, repaymentTerm: 3, interestRate: 5 },
  { amount: 12345.67, repaymentTerm: 6, interestRate: 7 },
  { amount: 99999, repaymentTerm: 12, interestRate: 12 },
  { amount: 100000, repaymentTerm: 36, interestRate: 36 },
  { amount: 3333.33, repaymentTerm: 7, interestRate: 0 },
  { amount: 9999.99, repaymentTerm: 5, interestRate: 36 },
  { amount: 10000, repaymentTerm: 6, interestRate: 8 },
  { amount: 12000, repaymentTerm: 6, interestRate: 8 },
];

for (const c of cases) {
  const req = { amount: c.amount, repaymentTerm: c.repaymentTerm, interestRate: c.interestRate, _id: 'x', borrower: 'y' };
  const { totalPayable, installments } = generateRepaymentSchedule(req);
  const sum = installments.reduce((s, i) => s + i.amount, 0);
  const n = installments.length;
  const minAmt = Math.min(...installments.map(i => i.amount));
  const maxAmt = Math.max(...installments.map(i => i.amount));
  console.log('case:', JSON.stringify({case: c, totalPayable, n, sum, diff: sum - totalPayable, minAmt, maxAmt, last: installments[n-1].amount, base: installments[n>1?n-2:0].amount}));
}