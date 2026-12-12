import { Role } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { inrToPaise } from '../../src/utils/money';
import { createTestUser } from '../helpers/auth';
import { resetDatabase } from '../helpers/db';

describe('POST /api/events/:id/add-seats', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  async function seedEvent(seatsAvailable = 25) {
    return prisma.event.create({
      data: {
        eventCode: 'VNV-SEA-401',
        name: 'Goa Sunset Music Festival',
        venue: 'Goa',
        category: 'Festival',
        dateTime: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        ticketPricePaise: inrToPaise(1999),
        seatsAvailable,
      },
    });
  }

  it('allows an administrator to add seats to an event', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });
    const event = await seedEvent(25);

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.event.seatsAvailable).toBe(75);

    const updated = await prisma.event.findUnique({ where: { id: event.id } });
    expect(updated?.seatsAvailable).toBe(75);
  });

  it('forbids customers from adding seats with 403', async () => {
    const customer = await createTestUser({ role: Role.CUSTOMER });
    const event = await seedEvent(25);

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ seats: 20 });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');

    const unchanged = await prisma.event.findUnique({ where: { id: event.id } });
    expect(unchanged?.seatsAvailable).toBe(25);
  });

  it('rejects zero, negative, fractional, and invalid seat quantities without modifying seats', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });
    const event = await seedEvent(25);

    const invalidPayloads = [
      { seats: 0 },
      { seats: -10 },
      { seats: 5.5 },
      { seats: '50' },
      {},
    ];

    for (const payload of invalidPayloads) {
      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }

    const unchanged = await prisma.event.findUnique({ where: { id: event.id } });
    expect(unchanged?.seatsAvailable).toBe(25);
  });

  it('returns 404 when adding seats to a nonexistent or soft-deleted event', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });

    const res = await request(app)
      .post('/api/events/nonexistent-id/add-seats')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ seats: 10 });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });
});
