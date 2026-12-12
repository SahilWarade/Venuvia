import { Role } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { createTestUser } from '../helpers/auth';
import { resetDatabase } from '../helpers/db';

describe('POST /api/events', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  const validEventPayload = () => ({
    eventCode: 'VNV-CON-001',
    name: 'Pune Music Festival',
    venue: 'Pune, Maharashtra',
    category: 'Concert',
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 999,
    seatsAvailable: 150,
    description: 'An evening of live music and entertainment.',
  });

  it('allows an administrator to create a new event', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });
    const payload = validEventPayload();

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.event).toMatchObject({
      eventCode: 'VNV-CON-001',
      name: 'Pune Music Festival',
      venue: 'Pune, Maharashtra',
      category: 'Concert',
      ticketPrice: 999,
      seatsAvailable: 150,
      description: 'An evening of live music and entertainment.',
    });
    expect(res.body.data.event.id).toBeTypeOf('string');
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app)
      .post('/api/events')
      .send(validEventPayload());

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects customer users with 403', async () => {
    const customer = await createTestUser({ role: Role.CUSTOMER });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${customer.token}`)
      .send(validEventPayload());

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects duplicate event codes with 409 without altering existing event', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send(validEventPayload());

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        ...validEventPayload(),
        eventCode: 'vnv-con-001',
        name: 'Conflicting Festival',
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('EVENT_CODE_EXISTS');

    const events = await prisma.event.findMany();
    expect(events).toHaveLength(1);
    expect(events[0].name).toBe('Pune Music Festival');
  });

  it('rejects negative ticket price with 400', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ ...validEventPayload(), ticketPrice: -50 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects negative or decimal seat counts with 400', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });

    const negRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ ...validEventPayload(), seatsAvailable: -5 });
    expect(negRes.status).toBe(400);

    const decRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ ...validEventPayload(), seatsAvailable: 12.5 });
    expect(decRes.status).toBe(400);
  });
});
