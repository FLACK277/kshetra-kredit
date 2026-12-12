const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const LoanRequest = require('../src/models/LoanRequest');
const Funding = require('../src/models/Funding');
const Repayment = require('../src/models/Repayment');

async function createUserAndToken({ name, email, role }) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123',
    role
  });
  return { user: res.body.user, token: res.body.token };
}

describe('Loans API (/api/loans)', () => {
  test('BORROWER can create loan; LENDER and unauthenticated users are rejected', async () => {
    const borrower = await createUserAndToken({
      name: 'Borrower A',
      email: 'borrower.a@example.com',
      role: 'BORROWER'
    });
    const lender = await createUserAndToken({
      name: 'Lender A',
      email: 'lender.a@example.com',
      role: 'LENDER'
    });

    const unauth = await request(app).post('/api/loans').send({
      amount: 10000,
      purpose: 'Organic farming seeds and tools',
      repaymentTerm: 12
    });
    expect(unauth.status).toBe(401);

    const forbidden = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${lender.token}`)
      .send({
        amount: 10000,
        purpose: 'Organic farming seeds and tools',
        repaymentTerm: 12
      });
    expect(forbidden.status).toBe(403);

    const invalid = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${borrower.token}`)
      .send({
        amount: 500,
        purpose: 'Short',
        repaymentTerm: 48
      });
    expect(invalid.status).toBe(400);

    const valid = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${borrower.token}`)
      .send({
        amount: 12000,
        purpose: 'Organic farming seeds and tools',
        repaymentTerm: 6
      });
    expect(valid.status).toBe(201);
    expect(valid.body.loanRequest.status).toBe('PENDING');

    const dbLoan = await LoanRequest.findById(valid.body.loanRequest.id);
    expect(dbLoan).not.toBeNull();
    expect(dbLoan.amount).toBe(12000);
  });

  test('GET /api/loans supports filtering, search, sorting, and validates IDs', async () => {
    const borrower = await createUserAndToken({
      name: 'Sita Devi',
      email: 'sita@example.com',
      role: 'BORROWER'
    });

    const l1 = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${borrower.token}`)
      .send({
        amount: 15000,
        purpose: 'Handloom weaving loom repair',
        repaymentTerm: 12
      });

    const listRes = await request(app).get('/api/loans?search=Handloom&sort=amount-high');
    expect(listRes.status).toBe(200);
    expect(listRes.body.loans).toHaveLength(1);

    const badStatus = await request(app).get('/api/loans?status=INVALID');
    expect(badStatus.status).toBe(400);

    const badId = await request(app).get('/api/loans/not-an-object-id');
    expect(badId.status).toBe(400);

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFound = await request(app).get(`/api/loans/${missingId}`);
    expect(notFound.status).toBe(404);

    const byId = await request(app).get(`/api/loans/${l1.body.loanRequest.id}`);
    expect(byId.status).toBe(200);
    expect(byId.body.loanRequest.purpose).toMatch(/Handloom/);
  });

  test('LENDER can partially and fully fund a loan, generating repayment schedule in DB', async () => {
    const borrower = await createUserAndToken({
      name: 'Ram Singh',
      email: 'ram@example.com',
      role: 'BORROWER'
    });
    const lender = await createUserAndToken({
      name: 'Lakshmi Devi',
      email: 'lakshmi@example.com',
      role: 'LENDER'
    });

    const created = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${borrower.token}`)
      .send({
        amount: 10000,
        purpose: 'Solar irrigation pump setup for farm',
        repaymentTerm: 4
      });
    const loanId = created.body.loanRequest.id;

    // Borrower cannot fund own loan (role forbidden)
    const selfRole = await request(app)
      .post(`/api/loans/${loanId}/fund`)
      .set('Authorization', `Bearer ${borrower.token}`)
      .send({ amount: 500 });
    expect(selfRole.status).toBe(403);

    // Minimum funding slice validation
    const tooSmall = await request(app)
      .post(`/api/loans/${loanId}/fund`)
      .set('Authorization', `Bearer ${lender.token}`)
      .send({ amount: 50 });
    expect(tooSmall.status).toBe(400);

    // Partial fund -> FUNDING
    const partial = await request(app)
      .post(`/api/loans/${loanId}/fund`)
      .set('Authorization', `Bearer ${lender.token}`)
      .send({ amount: 4000 });
    expect(partial.status).toBe(200);
    expect(partial.body.loanRequest.status).toBe('FUNDING');
    expect(partial.body.loanRequest.amountFunded).toBe(4000);

    // Over-funding rejected
    const overFund = await request(app)
      .post(`/api/loans/${loanId}/fund`)
      .set('Authorization', `Bearer ${lender.token}`)
      .send({ amount: 7000 });
    expect(overFund.status).toBe(400);

    // Final slice -> FUNDED + Repayment schedule generated
    const finalFund = await request(app)
      .post(`/api/loans/${loanId}/fund`)
      .set('Authorization', `Bearer ${lender.token}`)
      .send({ amount: 6000 });
    expect(finalFund.status).toBe(200);
    expect(finalFund.body.loanRequest.status).toBe('FUNDED');
    expect(finalFund.body.scheduleCreated).toBe(true);

    const fundings = await Funding.find({ loanRequest: loanId });
    expect(fundings).toHaveLength(2);

    const schedule = await Repayment.find({ loanRequest: loanId });
    expect(schedule).toHaveLength(4);

    // Cannot fund already FUNDED loan
    const closedFund = await request(app)
      .post(`/api/loans/${loanId}/fund`)
      .set('Authorization', `Bearer ${lender.token}`)
      .send({ amount: 100 });
    expect(closedFund.status).toBe(400);
  });

  test('POST /api/loans/:id/repay enforces owner authorization, bounds, and REPAID transition', async () => {
    const owner = await createUserAndToken({
      name: 'Owner Borrower',
      email: 'owner@example.com',
      role: 'BORROWER'
    });
    const otherBorrower = await createUserAndToken({
      name: 'Other Borrower',
      email: 'other@example.com',
      role: 'BORROWER'
    });
    const lender = await createUserAndToken({
      name: 'Lender B',
      email: 'lender.b@example.com',
      role: 'LENDER'
    });

    const created = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        amount: 6000,
        purpose: 'Tailoring workshop equipment purchase',
        repaymentTerm: 2
      });
    const loanId = created.body.loanRequest.id;

    // Cannot repay before FUNDED
    const beforeFunded = await request(app)
      .post(`/api/loans/${loanId}/repay`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ amount: 1000 });
    expect(beforeFunded.status).toBe(400);

    await request(app)
      .post(`/api/loans/${loanId}/fund`)
      .set('Authorization', `Bearer ${lender.token}`)
      .send({ amount: 6000 });

    // Other borrower forbidden
    const wrongUser = await request(app)
      .post(`/api/loans/${loanId}/repay`)
      .set('Authorization', `Bearer ${otherBorrower.token}`)
      .send({ amount: 1000 });
    expect(wrongUser.status).toBe(403);

    // Zero payment rejected
    const zeroPay = await request(app)
      .post(`/api/loans/${loanId}/repay`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ amount: 0 });
    expect(zeroPay.status).toBe(400);

    // Calculate total scheduled
    const schedule = await Repayment.find({ loanRequest: loanId });
    const totalPayable = schedule.reduce((s, r) => s + r.amount, 0);

    // Overpayment rejected
    const overPay = await request(app)
      .post(`/api/loans/${loanId}/repay`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ amount: totalPayable + 500 });
    expect(overPay.status).toBe(400);

    // Pay full outstanding balance
    const fullPay = await request(app)
      .post(`/api/loans/${loanId}/repay`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ amount: totalPayable });
    expect(fullPay.status).toBe(200);
    expect(fullPay.body.loanRequest.status).toBe('REPAID');
    expect(fullPay.body.remainingAmount).toBe(0);
  });
});
