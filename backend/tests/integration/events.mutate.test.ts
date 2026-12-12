import { Role } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { inrToPaise } from '../../src/utils/money';
import { createTestUser } from '../helpers/auth';
import { resetDatabase } from '../helpers/db';

describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  async function createSeedEvent(overrides?: Partial<{
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    ticketPricePaise: number;
    seatsAvailable: number;
  }>) {
    return prisma.event.create({
      data: {
        eventCode: overrides?.eventCode ?? 'VNV-CON-001',
        name: overrides?.name ?? 'Pune Music Festival',
        venue: overrides?.venue ?? 'Pune, Maharashtra',
        category: overrides?.category ?? 'Concert',
        dateTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        ticketPricePaise: overrides?.ticketPricePaise ?? inrToPaise(999),
        seatsAvailable: overrides?.seatsAvailable ?? 150,
      },
    });
  }

  it('allows an administrator to update event details and keep the same eventCode', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });
    const event = await createSeedEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'VNV-CON-001',
        name: 'Pune Music Festival Grand Finale',
        venue: 'Balewadi Stadium, Pune',
        category: 'Festival',
        dateTime: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        ticketPrice: 1299,
        seatsAvailable: 200,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.event).toMatchObject({
      id: event.id,
      eventCode: 'VNV-CON-001',
      name: 'Pune Music Festival Grand Finale',
      venue: 'Balewadi Stadium, Pune',
      category: 'Festival',
      ticketPrice: 1299,
      seatsAvailable: 200,
    });
  });

  it('rejects updating eventCode to another existing event code with 409', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });
    const first = await createSeedEvent({ eventCode: 'VNV-CON-001' });
    const second = await createSeedEvent({
      eventCode: 'VNV-DEV-002',
      name: 'Bengaluru Developer Summit',
    });

    const res = await request(app)
      .put(`/api/events/${second.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: first.eventCode,
        name: 'Attempted Code Hijack',
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CODE_EXISTS');

    const unchanged = await prisma.event.findUnique({
      where: { id: second.id },
    });
    expect(unchanged?.eventCode).toBe('VNV-DEV-002');
    expect(unchanged?.name).toBe('Bengaluru Developer Summit');
  });

  it('returns 404 when updating a nonexistent event', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });

    const res = await request(app)
      .put('/api/events/nonexistent-id')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Updated Name' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('forbids customers from updating or deleting events', async () => {
    const customer = await createTestUser({ role: Role.CUSTOMER });
    const event = await createSeedEvent();

    const putRes = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ name: 'Hacked' });
    expect(putRes.status).toBe(403);

    const delRes = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${customer.token}`);
    expect(delRes.status).toBe(403);
  });

  it('soft-deletes an event while preserving historical bookings and returns 404 thereafter', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });
    const customer = await createTestUser({ role: Role.CUSTOMER });
    const event = await createSeedEvent();

    const booking = await prisma.booking.create({
      data: {
        userId: customer.id,
        eventId: event.id,
        tickets: 2,
        totalPricePaise: inrToPaise(1998),
      },
    });

    const delRes = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`);

    expect(delRes.status).toBe(200);
    expect(delRes.body.success).toBe(true);

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(listRes.body.data.events).toHaveLength(0);

    const preservedBooking = await prisma.booking.findUnique({
      where: { id: booking.id },
    });
    expect(preservedBooking).not.toBeNull();

    const secondDel = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(secondDel.status).toBe(404);
  });
});
