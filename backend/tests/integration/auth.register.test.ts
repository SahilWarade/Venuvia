import bcrypt from 'bcryptjs';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { resetDatabase } from '../helpers/db';

describe('POST /api/auth/register', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  it('registers a new customer with hashed password and safe response payload', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Aarav Kulkarni',
      email: 'Aarav.Kulkarni@Example.com',
      password: 'SecurePassword123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toMatchObject({
      name: 'Aarav Kulkarni',
      email: 'aarav.kulkarni@example.com',
      role: 'CUSTOMER',
    });
    expect(res.body.data.user.id).toBeTypeOf('string');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.password).toBeUndefined();

    const saved = await prisma.user.findUnique({
      where: { email: 'aarav.kulkarni@example.com' },
    });
    expect(saved).not.toBeNull();
    expect(saved!.role).toBe('CUSTOMER');
    expect(saved!.passwordHash).not.toBe('SecurePassword123');
    const matches = await bcrypt.compare('SecurePassword123', saved!.passwordHash);
    expect(matches).toBe(true);
  });

  it('rejects duplicate email registration with 409 conflict', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: 'duplicate@example.com',
      password: 'SecurePassword123',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'DUPLICATE@example.com',
      password: 'AnotherPassword123',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('rejects invalid email format with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'not-an-email',
      password: 'SecurePassword123',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects missing required fields with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'missing@example.com',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects weak or short password with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Weak Pass',
      email: 'weak@example.com',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('prevents administrator role escalation during registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Escalation Attempt',
      email: 'escalate@example.com',
      password: 'SecurePassword123',
      role: 'ADMIN',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('CUSTOMER');

    const saved = await prisma.user.findUnique({
      where: { email: 'escalate@example.com' },
    });
    expect(saved?.role).toBe('CUSTOMER');
  });
});
