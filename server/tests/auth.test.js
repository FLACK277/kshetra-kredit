const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

describe('Auth API (/api/auth)', () => {
  test('POST /api/auth/register creates a BORROWER with hashed password and returns token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Asha Devi',
      email: 'asha@example.com',
      password: 'Password123',
      role: 'BORROWER'
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('asha@example.com');
    expect(res.body.user.role).toBe('BORROWER');
    expect(res.body.user.password).toBeUndefined();

    const dbUser = await User.findOne({ email: 'asha@example.com' }).select('+password');
    expect(dbUser).not.toBeNull();
    expect(dbUser.password).not.toBe('Password123');
    expect(dbUser.password.startsWith('$2')).toBe(true);
  });

  test('POST /api/auth/register rejects duplicate email with 409', async () => {
    await User.create({
      name: 'Existing User',
      email: 'dup@example.com',
      password: 'Password123',
      role: 'LENDER'
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Another User',
      email: 'dup@example.com',
      password: 'Password123',
      role: 'LENDER'
    });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
  });

  test('POST /api/auth/register rejects invalid and missing fields with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
      role: 'ADMIN'
    });

    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
  });

  test('POST /api/auth/login succeeds with valid credentials and rejects bad password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Lender One',
      email: 'lender1@example.com',
      password: 'SecretPass1',
      role: 'LENDER'
    });

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'lender1@example.com',
      password: 'SecretPass1'
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toBeTruthy();
    expect(okRes.body.user.role).toBe('LENDER');

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'lender1@example.com',
      password: 'WrongPassword'
    });
    expect(badRes.status).toBe(401);
  });

  test('GET /api/auth/me returns user for valid token and 401 when missing/invalid', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Me User',
      email: 'me@example.com',
      password: 'Password123',
      role: 'BORROWER'
    });

    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const invalid = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalid.status).toBe(401);

    const ok = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(ok.status).toBe(200);
    expect(ok.body.user.email).toBe('me@example.com');
  });
});
