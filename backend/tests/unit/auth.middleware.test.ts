import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { authenticate, requireRole } from '../../src/middleware/auth.middleware';
import { errorHandler } from '../../src/middleware/error.middleware';
import { signAuthToken } from '../../src/utils/jwt';

function buildProtectedTestApp() {
  const app = express();
  app.get('/protected', authenticate, (req, res) => {
    res.status(200).json({ success: true, user: req.user });
  });
  app.get('/admin-only', authenticate, requireRole('ADMIN'), (_req, res) => {
    res.status(200).json({ success: true });
  });
  app.use(errorHandler);
  return app;
}

describe('Auth & Role Middleware', () => {
  const app = buildProtectedTestApp();

  it('rejects requests missing an authorization token with 401', async () => {
    const res = await request(app).get('/protected');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects malformed authorization headers with 401', async () => {
    const res = await request(app)
      .get('/protected')
      .set('Authorization', 'Token abc123');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid JWT tokens with 401', async () => {
    const res = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer invalid.jwt.token');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejects expired JWT tokens with 401', async () => {
    const expiredToken = jwt.sign(
      { sub: 'user-1', email: 'user@example.com', role: 'CUSTOMER' },
      process.env.JWT_SECRET!,
      { expiresIn: -10 }
    );

    const res = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('allows valid JWT tokens and attaches user context to request', async () => {
    const token = signAuthToken({
      sub: 'user-1',
      email: 'user@example.com',
      role: 'CUSTOMER',
    });

    const res = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: 'user-1',
      email: 'user@example.com',
      role: 'CUSTOMER',
    });
  });

  it('forbids CUSTOMER users from accessing ADMIN-only routes with 403', async () => {
    const customerToken = signAuthToken({
      sub: 'cust-1',
      email: 'cust@example.com',
      role: 'CUSTOMER',
    });

    const res = await request(app)
      .get('/admin-only')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows ADMIN users to access ADMIN-only routes', async () => {
    const adminToken = signAuthToken({
      sub: 'admin-1',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    const res = await request(app)
      .get('/admin-only')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
