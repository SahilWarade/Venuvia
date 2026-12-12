import { Role } from '@prisma/client';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { resetClock, setClock } from '../../src/utils/clock';
import { inrToPaise } from '../../src/utils/money';
import { createTestUser } from '../helpers/auth';
import { resetDatabase } from '../helpers/db';

describe('POST /api/events/:id/book', () => {
  const app = createApp();
  const baseNow = new Date('2027-01-10T12:00:00.000Z');

  beforeEach(async () => {
    await resetDatabase();
    setClock(() => baseNow);
  });

  afterEach(() => {
    resetClock();
  });

  async function createUpcomingEvent(overrides?: Partial<{
    eventCode: string;
    ticketPricePaise: number;
    seatsAvailable: number;
    dateTime: Date;
    deletedAt: Date | null;
  }>) {
    return prisma.event.create({
      data: {
        eventCode: overrides?.eventCode ?? 'VNV-CON-101',
        name: 'Pune Music Festival',
        venue: 'Pune, Maharashtra',
        category: 'Concert',
        dateTime:
          overrides?.dateTime ?? new Date('2027-02-15T18:30:00.000Z'),
        ticketPricePaise: overrides?.ticketPricePaise ?? inrToPaise(500),
        seatsAvailable: overrides?.seatsAvailable ?? 100,
        deletedAt: overrides?.deletedAt ?? null,
      },
    });
  }

  it('requires authentication to book tickets', async () => {
    const event = await createUpcomingEvent();

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .send({ tickets: 2 });

    expect(res.status).toBe(401);
  });

  it('books tickets, calculates total price accurately, and deducts available seats', async () => {
    const customer = await createTestUser({ role: Role.CUSTOMER });
    const event = await createUpcomingEvent({
      ticketPricePaise: inrToPaise(500),
      seatsAvailable: 100,
    });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.booking).toMatchObject({
      userId: customer.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: 1000,
      status: 'CONFIRMED',
    });
    expect(res.body.data.booking.id).toBeTypeOf('string');
    expect(res.body.data.booking.bookedAt).toBeTypeOf('string');
    expect(res.body.data.event.seatsAvailable).toBe(98);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(updatedEvent?.seatsAvailable).toBe(98);
  });

  it('allows booking the exact remaining seat count', async () => {
    const customer = await createTestUser({ role: Role.CUSTOMER });
    const event = await createUpcomingEvent({ seatsAvailable: 3 });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.data.event.seatsAvailable).toBe(0);
  });

  it('rejects booking more tickets than available seats without changing seats', async () => {
    const customer = await createTestUser({ role: Role.CUSTOMER });
    const event = await createUpcomingEvent({ seatsAvailable: 3 });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ tickets: 4 });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');

    const unchanged = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(unchanged?.seatsAvailable).toBe(3);
  });

  it('rejects booking a sold-out event', async () => {
    const customer = await createTestUser({ role: Role.CUSTOMER });
    const event = await createUpcomingEvent({ seatsAvailable: 0 });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');
  });

  it('rejects zero, negative, decimal, missing, and non-numeric ticket quantities without changing seats', async () => {
    const customer = await createTestUser({ role: Role.CUSTOMER });
    const event = await createUpcomingEvent({ seatsAvailable: 10 });

    const invalidPayloads = [
      { tickets: 0 },
      { tickets: -2 },
      { tickets: 1.5 },
      { tickets: '2' },
      {},
    ];

    for (const payload of invalidPayloads) {
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${customer.token}`)
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }

    const unchanged = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(unchanged?.seatsAvailable).toBe(10);
  });
});
