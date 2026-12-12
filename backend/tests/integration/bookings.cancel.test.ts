import { Role } from '@prisma/client';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { resetClock, setClock } from '../../src/utils/clock';
import { inrToPaise } from '../../src/utils/money';
import { createTestUser } from '../helpers/auth';
import { resetDatabase } from '../helpers/db';

describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
  const app = createApp();
  const baseNow = new Date('2027-01-10T12:00:00.000Z');

  beforeEach(async () => {
    await resetDatabase();
    setClock(() => baseNow);
  });

  afterEach(() => {
    resetClock();
  });

  async function seedEvent(overrides?: Partial<{
    eventCode: string;
    dateTime: Date;
    seatsAvailable: number;
    ticketPricePaise: number;
  }>) {
    return prisma.event.create({
      data: {
        eventCode: overrides?.eventCode ?? 'VNV-BK-301',
        name: 'Hyderabad Startup Conference',
        venue: 'Hyderabad',
        category: 'Conference',
        dateTime:
          overrides?.dateTime ?? new Date('2027-02-20T09:00:00.000Z'),
        ticketPricePaise: overrides?.ticketPricePaise ?? inrToPaise(1000),
        seatsAvailable: overrides?.seatsAvailable ?? 50,
      },
    });
  }

  it('requires authentication for /api/bookings/me and /api/bookings/:id/cancel', async () => {
    const listRes = await request(app).get('/api/bookings/me');
    expect(listRes.status).toBe(401);

    const cancelRes = await request(app).post('/api/bookings/any-id/cancel');
    expect(cancelRes.status).toBe(401);
  });

  it('returns only the authenticated user bookings with event details', async () => {
    const userA = await createTestUser({ role: Role.CUSTOMER });
    const userB = await createTestUser({ role: Role.CUSTOMER });
    const event = await seedEvent({ seatsAvailable: 20 });

    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ tickets: 2 });

    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ tickets: 3 });

    const resA = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userA.token}`);

    expect(resA.status).toBe(200);
    expect(resA.body.success).toBe(true);
    expect(resA.body.data.bookings).toHaveLength(1);
    expect(resA.body.data.bookings[0]).toMatchObject({
      userId: userA.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: 2000,
      status: 'CONFIRMED',
      event: {
        id: event.id,
        eventCode: 'VNV-BK-301',
        name: 'Hyderabad Startup Conference',
        venue: 'Hyderabad',
      },
    });
  });

  it('cancels a booking, sets status to CANCELLED, records cancelledAt, and restores seats', async () => {
    const user = await createTestUser({ role: Role.CUSTOMER });
    const event = await seedEvent({ seatsAvailable: 20 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.data.booking.id;

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user.token}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.success).toBe(true);
    expect(cancelRes.body.data.booking.status).toBe('CANCELLED');
    expect(cancelRes.body.data.booking.cancelledAt).toBeTypeOf('string');
    expect(cancelRes.body.data.event.seatsAvailable).toBe(20);

    const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(dbEvent?.seatsAvailable).toBe(20);
  });

  it('rejects cancelling the same booking twice without restoring seats again', async () => {
    const user = await createTestUser({ role: Role.CUSTOMER });
    const event = await seedEvent({ seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 3 });
    const bookingId = bookRes.body.data.booking.id;

    const firstCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user.token}`);
    expect(firstCancel.status).toBe(200);

    const secondCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user.token}`);
    expect(secondCancel.status).toBe(409);
    expect(secondCancel.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');

    const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(dbEvent?.seatsAvailable).toBe(10);
  });

  it('prevents cancelling another user booking with 403', async () => {
    const owner = await createTestUser({ role: Role.CUSTOMER });
    const other = await createTestUser({ role: Role.CUSTOMER });
    const event = await seedEvent({ seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ tickets: 2 });
    const bookingId = bookRes.body.data.booking.id;

    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${other.token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');

    const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(dbEvent?.seatsAvailable).toBe(8);
  });

  it('rejects cancellation after the event has started or at exact start time', async () => {
    const user = await createTestUser({ role: Role.CUSTOMER });
    const event = await seedEvent({
      dateTime: new Date('2027-01-10T13:00:00.000Z'),
      seatsAvailable: 10,
    });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 2 });
    const bookingId = bookRes.body.data.booking.id;

    // Advance clock to exact event start time
    setClock(() => new Date('2027-01-10T13:00:00.000Z'));

    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user.token}`);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');

    const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(dbEvent?.seatsAvailable).toBe(8);
  });

  it('returns 404 when cancelling a nonexistent booking', async () => {
    const user = await createTestUser({ role: Role.CUSTOMER });

    const res = await request(app)
      .post('/api/bookings/nonexistent-booking-id/cancel')
      .set('Authorization', `Bearer ${user.token}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('BOOKING_NOT_FOUND');
  });

  it('prevents concurrent cancellations from restoring seats twice', async () => {
    const user = await createTestUser({ role: Role.CUSTOMER });
    const event = await seedEvent({ seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.data.booking.id;

    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user.token}`),
      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user.token}`),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(dbEvent?.seatsAvailable).toBe(10);
  });
});
