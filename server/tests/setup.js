const mongoose = require('mongoose');
const { connectDB, disconnectDB, getTestMongoUri } = require('../src/config/db');
const User = require('../src/models/User');
const LoanRequest = require('../src/models/LoanRequest');
const Funding = require('../src/models/Funding');
const Repayment = require('../src/models/Repayment');

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  const testUri = getTestMongoUri();
  await connectDB(testUri);

  if (mongoose.connection.name !== 'app_test') {
    throw new Error(`Safety abort: expected app_test database, got ${mongoose.connection.name}`);
  }
});

beforeEach(async () => {
  if (mongoose.connection.name !== 'app_test') {
    throw new Error(`Safety abort: refusing to clear ${mongoose.connection.name}`);
  }
  await Promise.all([
    Repayment.deleteMany({}),
    Funding.deleteMany({}),
    LoanRequest.deleteMany({}),
    User.deleteMany({})
  ]);
});

afterAll(async () => {
  if (mongoose.connection.name === 'app_test') {
    await Promise.all([
      Repayment.deleteMany({}),
      Funding.deleteMany({}),
      LoanRequest.deleteMany({}),
      User.deleteMany({})
    ]);
  }
  await disconnectDB();
});
