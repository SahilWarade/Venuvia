import { Role } from '@prisma/client';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { bookTickets } from '../../src/modules/bookings/bookings.service';
import { resetClock, setClock } from '../../src/utils/clock';
import { inrToPaise } from '../../src/utils/money';
import { createTestUser } from '../helpers/auth';
import { resetDatabase } from '../helpers/db';

describe('Booking Business Rules, Rollback & Concurrency', () => {
  const app = createApp();
  const baseNow = new Date('2027-01-10T12:00:00.000Z');

  beforeEach(async () => {
    await resetDatabase();
    setClock(() => baseNow);
  });

  afterEach(() => {
    resetClock();
  });

  it('rejects booking a past event without changing seats', async () => {
    const customer = await createTestUser({ role: Role.CUSTOMER });
    const event = await prisma.event.create({
      data: {
        eventCode: 'VNV-PAST-201',
        name: 'Yesterday Concert',
        venue: 'Pune',
        category: 'Concert',
        dateTime: new Date('2027-01-09T12:00:00.000Z'),
        ticketPricePaise: inrToPaise(500),
        seatsAvailable: 20,
      },
    });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ tickets: 2 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');

    const unchanged = await prisma.event.findUnique({ where: { id: event.id } });
    expect(unchanged?.seatsAvailable).toBe(20);
  });

  it('rejects booking at the exact event start time', async () => {
    const customer = await createTestUser({ role: Role.CUSTOMER });
    const event = await prisma.event.create({
      data: {
        eventCode: 'VNV-NOW-202',
        name: 'Exact Start Show',
        venue: 'Mumbai',
        category: 'Comedy',
        dateTime: new Date(baseNow.getTime()),
        ticketPricePaise: inrToPaise(400),
        seatsAvailable: 15,
      },
    });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
  });

  it('rejects booking a deleted or nonexistent event with 404', async () => {
    const customer = await createTestUser({ role: Role.CUSTOMER });
    const deletedEvent = await prisma.event.create({
      data: {
        eventCode: 'VNV-DEL-203',
        name: 'Cancelled Show',
        venue: 'Delhi',
        category: 'Theatre',
        dateTime: new Date('2027-03-01T18:00:00.000Z'),
        ticketPricePaise: inrToPaise(750),
        seatsAvailable: 50,
        deletedAt: new Date('2027-01-05T00:00:00.000Z'),
      },
    });

    const delRes = await request(app)
      .post(`/api/events/${deletedEvent.id}/book`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ tickets: 1 });
    expect(delRes.status).toBe(404);
    expect(delRes.body.error.code).toBe('EVENT_NOT_FOUND');

    const missingRes = await request(app)
      .post('/api/events/nonexistent-event-id/book')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ tickets: 1 });
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('keeps historical booking totalPrice unchanged after event ticketPrice is updated', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });
    const customer = await createTestUser({ role: Role.CUSTOMER });
    const event = await prisma.event.create({
      data: {
        eventCode: 'VNV-PRC-204',
        name: 'Dynamic Price Workshop',
        venue: 'Ahmedabad',
        category: 'Workshop',
        dateTime: new Date('2027-03-15T10:00:00.000Z'),
        ticketPricePaise: inrToPaise(499.5),
        seatsAvailable: 40,
      },
    });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ tickets: 3 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.booking.totalPrice).toBe(1498.5);

    const updateRes = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ ticketPrice: 1200 });
    expect(updateRes.status).toBe(200);

    const storedBooking = await prisma.booking.findUnique({
      where: { id: bookRes.body.data.booking.id },
    });
    expect(storedBooking?.totalPricePaise).toBe(inrToPaise(1498.5));
  });

  it('rolls back seat deduction when booking record creation fails inside transaction', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'VNV-RBK-205',
        name: 'Rollback Verification Event',
        venue: 'Nagpur',
        category: 'Festival',
        dateTime: new Date('2027-04-01T17:00:00.000Z'),
        ticketPricePaise: inrToPaise(300),
        seatsAvailable: 10,
      },
    });

    await expect(
      bookTickets('nonexistent-user-id', event.id, 3)
    ).rejects.toThrow();

    const afterFailure = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(afterFailure?.seatsAvailable).toBe(10);

    const bookings = await prisma.booking.findMany({
      where: { eventId: event.id },
    });
    expect(bookings).toHaveLength(0);
  });

  it('prevents overselling when two users concurrently book 4 seats each out of 5 available', async () => {
    const userA = await createTestUser({ role: Role.CUSTOMER });
    const userB = await createTestUser({ role: Role.CUSTOMER });
    const event = await prisma.event.create({
      data: {
        eventCode: 'VNV-CNC-206',
        name: 'High Demand Concert',
        venue: 'Goa',
        category: 'Concert',
        dateTime: new Date('2027-04-10T19:00:00.000Z'),
        ticketPricePaise: inrToPaise(1500),
        seatsAvailable: 5,
      },
    });

    const [resA, resB] = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ tickets: 4 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ tickets: 4 }),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(updatedEvent?.seatsAvailable).toBe(1);

    const bookings = await prisma.booking.findMany({
      where: { eventId: event.id },
    });
    expect(bookings).toHaveLength(1);
    expect(bookings[0].tickets).toBe(4);
  });

  it('prevents overselling across 5 concurrent booking requests for 2 seats each out of 5', async () => {
    const users = await Promise.all(
      Array.from({ length: 5 }, () => createTestUser({ role: Role.CUSTOMER }))
    );
    const event = await prisma.event.create({
      data: {
        eventCode: 'VNV-CNC-207',
        name: 'Burst Concurrency Show',
        venue: 'Hyderabad',
        category: 'Conference',
        dateTime: new Date('2027-04-20T10:00:00.000Z'),
        ticketPricePaise: inrToPaise(1000),
        seatsAvailable: 5,
      },
    });

    const responses = await Promise.all(
      users.map((u) =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${u.token}`)
          .send({ tickets: 2 })
      )
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);
    expect(successes).toHaveLength(2);
    expect(conflicts).toHaveLength(3);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(updatedEvent?.seatsAvailable).toBe(1);
  });
});
