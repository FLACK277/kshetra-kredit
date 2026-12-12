const { connectDB, disconnectDB } = require('./config/db');
const User = require('./models/User');
const LoanRequest = require('./models/LoanRequest');
const Funding = require('./models/Funding');
const Repayment = require('./models/Repayment');
const { generateRepaymentSchedule } = require('./utils/repaymentSchedule');

async function seedDatabase({ force = false } = {}) {
  await connectDB();

  const existingDemo = await User.findOne({ email: 'borrower@demo.com' });
  if (existingDemo && !force) {
    console.log('Seed data already present (borrower@demo.com exists). Skipping.');
    return;
  }

  if (force) {
    const demoEmails = [
      'borrower@demo.com',
      'lender@demo.com',
      'sita.devi@demo.com',
      'krishna.kumar@demo.com',
      'hari.prasad@demo.com'
    ];
    const demoUsers = await User.find({ email: { $in: demoEmails } }).select('_id');
    const demoUserIds = demoUsers.map((u) => u._id);
    const demoLoans = await LoanRequest.find({ borrower: { $in: demoUserIds } }).select('_id');
    const demoLoanIds = demoLoans.map((l) => l._id);

    await Promise.all([
      Repayment.deleteMany({ loanRequest: { $in: demoLoanIds } }),
      Funding.deleteMany({
        $or: [{ lender: { $in: demoUserIds } }, { loanRequest: { $in: demoLoanIds } }]
      }),
      LoanRequest.deleteMany({ _id: { $in: demoLoanIds } }),
      User.deleteMany({ _id: { $in: demoUserIds } })
    ]);
  }

  const demoBorrower = await User.create({
    name: 'Ram Singh',
    email: 'borrower@demo.com',
    password: 'password123',
    role: 'BORROWER',
    creditScore: 760,
    trustScore: 86
  });

  const sitaBorrower = await User.create({
    name: 'Sita Devi',
    email: 'sita.devi@demo.com',
    password: 'password123',
    role: 'BORROWER',
    creditScore: 720,
    trustScore: 82
  });

  const krishnaBorrower = await User.create({
    name: 'Krishna Kumar',
    email: 'krishna.kumar@demo.com',
    password: 'password123',
    role: 'BORROWER',
    creditScore: 790,
    trustScore: 91
  });

  const demoLender = await User.create({
    name: 'Lakshmi Devi',
    email: 'lender@demo.com',
    password: 'password123',
    role: 'LENDER',
    creditScore: 780,
    trustScore: 90
  });

  const hariLender = await User.create({
    name: 'Hari Prasad',
    email: 'hari.prasad@demo.com',
    password: 'password123',
    role: 'LENDER',
    creditScore: 750,
    trustScore: 85
  });

  const loan1 = await LoanRequest.create({
    amount: 24000,
    purpose: 'Organic Dairy & Fodder Expansion for Rural Cooperative',
    repaymentTerm: 12,
    interestRate: 8,
    status: 'FUNDING',
    amountFunded: 12000,
    borrower: demoBorrower._id
  });

  const loan2 = await LoanRequest.create({
    amount: 12000,
    purpose: 'Solar Irrigation Pump Repair & Drip Lines',
    repaymentTerm: 6,
    interestRate: 8,
    status: 'FUNDED',
    amountFunded: 12000,
    borrower: demoBorrower._id
  });

  await LoanRequest.create({
    amount: 30000,
    purpose: 'Handloom Weaving Loom Upgrade & Yarn Inventory',
    repaymentTerm: 12,
    interestRate: 8,
    status: 'PENDING',
    amountFunded: 0,
    borrower: sitaBorrower._id
  });

  const loan4 = await LoanRequest.create({
    amount: 18000,
    purpose: 'Tailoring Workshop Sewing Machines & Training',
    repaymentTerm: 9,
    interestRate: 8,
    status: 'FUNDING',
    amountFunded: 6000,
    borrower: krishnaBorrower._id
  });

  await Funding.insertMany([
    { amount: 7000, lender: demoLender._id, loanRequest: loan1._id },
    { amount: 5000, lender: hariLender._id, loanRequest: loan1._id },
    { amount: 8000, lender: demoLender._id, loanRequest: loan2._id },
    { amount: 4000, lender: hariLender._id, loanRequest: loan2._id },
    { amount: 6000, lender: demoLender._id, loanRequest: loan4._id }
  ]);

  const { installments } = generateRepaymentSchedule(loan2);
  installments[0].status = 'PAID';
  installments[0].paidAt = new Date();
  await Repayment.insertMany(installments);

  console.log('Seeded demo accounts and sample community loans successfully.');
}

if (require.main === module) {
  const force = process.argv.includes('--reset');
  seedDatabase({ force })
    .then(async () => {
      await disconnectDB();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed error:', err);
      await disconnectDB();
      process.exit(1);
    });
}

module.exports = { seedDatabase };
