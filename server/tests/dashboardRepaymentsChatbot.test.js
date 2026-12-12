const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

async function registerUser(name, email, role) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123',
    role
  });
  return { user: res.body.user, token: res.body.token };
}

describe('Dashboard, Repayments, Chatbot, Health & 404 APIs', () => {
  test('GET /api/health returns OK and unknown route returns 404', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('OK');
    expect(health.body.database).toBe('connected');

    const notFound = await request(app).get('/api/does-not-exist');
    expect(notFound.status).toBe(404);
  });

  test('End-to-end borrower/lender workflow across dashboard and repayments', async () => {
    const borrower = await registerUser('Kavita', 'kavita@example.com', 'BORROWER');
    const lender = await registerUser('Gopal', 'gopal@example.com', 'LENDER');

    // Unauthenticated blocked
    expect((await request(app).get('/api/dashboard/stats')).status).toBe(401);
    expect((await request(app).get('/api/repayments/my-schedule')).status).toBe(401);

    // Role isolation
    expect(
      (
        await request(app)
          .get('/api/dashboard/my-loans')
          .set('Authorization', `Bearer ${lender.token}`)
      ).status
    ).toBe(403);

    expect(
      (
        await request(app)
          .get('/api/dashboard/my-investments')
          .set('Authorization', `Bearer ${borrower.token}`)
      ).status
    ).toBe(403);

    // Borrower creates loan
    const created = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${borrower.token}`)
      .send({
        amount: 6000,
        purpose: 'Dairy fodder and veterinary supplies',
        repaymentTerm: 2
      });
    const loanId = created.body.loanRequest.id;

    // Lender funds full loan
    await request(app)
      .post(`/api/loans/${loanId}/fund`)
      .set('Authorization', `Bearer ${lender.token}`)
      .send({ amount: 6000 });

    // Lender dashboard checks
    const invRes = await request(app)
      .get('/api/dashboard/my-investments')
      .set('Authorization', `Bearer ${lender.token}`);
    expect(invRes.status).toBe(200);
    expect(invRes.body.investments).toHaveLength(1);
    expect(invRes.body.investments[0].expectedReturn).toBeGreaterThan(0);

    const lenderStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${lender.token}`);
    expect(lenderStats.status).toBe(200);
    expect(lenderStats.body.totalInvested).toBe(6000);

    // Borrower schedule & installment payments
    const schedRes = await request(app)
      .get('/api/repayments/my-schedule')
      .set('Authorization', `Bearer ${borrower.token}`);
    expect(schedRes.status).toBe(200);
    expect(schedRes.body.repayments).toHaveLength(2);

    const firstId = schedRes.body.repayments[0].id;
    const secondId = schedRes.body.repayments[1].id;

    const pay1 = await request(app)
      .post(`/api/repayments/${firstId}/pay`)
      .set('Authorization', `Bearer ${borrower.token}`);
    expect(pay1.status).toBe(200);
    expect(pay1.body.repayment.status).toBe('PAID');
    expect(pay1.body.loanStatus).toBe('FUNDED');

    // Double pay rejected
    const dupPay = await request(app)
      .post(`/api/repayments/${firstId}/pay`)
      .set('Authorization', `Bearer ${borrower.token}`);
    expect(dupPay.status).toBe(400);

    // Pay final installment -> loan REPAID & scores boosted
    const pay2 = await request(app)
      .post(`/api/repayments/${secondId}/pay`)
      .set('Authorization', `Bearer ${borrower.token}`);
    expect(pay2.status).toBe(200);
    expect(pay2.body.loanStatus).toBe('REPAID');

    const updatedBorrower = await User.findById(borrower.user.id);
    expect(updatedBorrower.trustScore).toBe(72);
    expect(updatedBorrower.creditScore).toBe(656);

    const myLoans = await request(app)
      .get('/api/dashboard/my-loans')
      .set('Authorization', `Bearer ${borrower.token}`);
    expect(myLoans.status).toBe(200);
    expect(myLoans.body.loans[0].status).toBe('REPAID');

    const borrowerStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${borrower.token}`);
    expect(borrowerStats.status).toBe(200);
    expect(borrowerStats.body.repaidLoans).toBe(1);
    expect(borrowerStats.body.outstandingAmount).toBe(0);
  });

  test('POST /api/chatbot/message handles English, Hindi, and validation errors', async () => {
    const empty = await request(app).post('/api/chatbot/message').send({ message: '   ' });
    expect(empty.status).toBe(400);

    const badLang = await request(app)
      .post('/api/chatbot/message')
      .send({ message: 'Hello', language: 'fr' });
    expect(badLang.status).toBe(400);

    const enRes = await request(app)
      .post('/api/chatbot/message')
      .send({ message: 'How do I create a loan request?', language: 'en' });
    expect(enRes.status).toBe(200);
    expect(enRes.body.message).toMatch(/loan request/i);
    expect(Array.isArray(enRes.body.suggestions)).toBe(true);

    const hiRes = await request(app)
      .post('/api/chatbot/message')
      .send({ message: 'चुकौती कार्यक्रम', language: 'hi' });
    expect(hiRes.status).toBe(200);
    expect(hiRes.body.message).toMatch(/चुकौती/);
  });
});
