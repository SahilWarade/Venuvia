import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { resetDatabase } from '../helpers/db';

describe('POST /api/auth/login', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
    await request(app).post('/api/auth/register').send({
      name: 'Meera Nair',
      email: 'meera@example.com',
      password: 'StrongPassword123',
    });
  });

  it('logs in with valid credentials and returns a signed JWT and safe user object', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'Meera@Example.com',
      password: 'StrongPassword123',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTypeOf('string');
    expect(res.body.data.user).toMatchObject({
      name: 'Meera Nair',
      email: 'meera@example.com',
      role: 'CUSTOMER',
    });
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const decoded = jwt.verify(
      res.body.data.token,
      process.env.JWT_SECRET!
    ) as jwt.JwtPayload;
    expect(decoded.sub).toBe(res.body.data.user.id);
    expect(decoded.role).toBe('CUSTOMER');
    expect(decoded.email).toBe('meera@example.com');
  });

  it('rejects incorrect password with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'meera@example.com',
      password: 'WrongPassword123',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects nonexistent user email with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'StrongPassword123',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects missing or malformed login payload with 400', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'not-an-email',
      password: '',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
