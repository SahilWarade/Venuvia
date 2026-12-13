import { Role } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { inrToPaise } from '../../src/utils/money';
import { createTestUser } from '../helpers/auth';
import { resetDatabase } from '../helpers/db';

describe('Full-Stack API End-to-End Lifecycle', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  it('completes full admin + customer journey from registration to cancellation and soft deletion', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });

    // 1. Admin creates an upcoming event
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'VNV-E2E-001',
        name: 'Pune Live Acoustic Night',
        venue: 'Bal Gandharva Rang Mandir, Pune',
        category: 'Concert',
        dateTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        ticketPrice: 750,
        seatsAvailable: 10,
        description: 'Intimate acoustic showcase.',
      });
    expect(createRes.status).toBe(201);
    const eventId = createRes.body.data.event.id as string;

    // 2. Customer registers and logs in
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Riya Deshmukh',
      email: 'riya.e2e@example.com',
      password: 'StrongPassword123!',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.role).toBe('CUSTOMER');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'riya.e2e@example.com',
      password: 'StrongPassword123!',
    });
    expect(loginRes.status).toBe(200);
    const customerToken = loginRes.body.data.token as string;

    // 3. Customer discovers and searches events
    const searchRes = await request(app)
      .get('/api/events/search?venue=Pune&category=Concert&minPrice=500&maxPrice=1000')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.events).toHaveLength(1);

    // 4. Customer books 3 tickets
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 3 });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.booking.totalPrice).toBe(2250);
    expect(bookRes.body.data.event.seatsAvailable).toBe(7);
    const bookingId = bookRes.body.data.booking.id as string;

    // 5. Admin raises ticket price; existing booking stays ₹2,250
    const priceUpdateRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ ticketPrice: 1200 });
    expect(priceUpdateRes.status).toBe(200);

    const myBookingsBeforeCancel = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(myBookingsBeforeCancel.status).toBe(200);
    expect(myBookingsBeforeCancel.body.data.bookings[0].totalPrice).toBe(2250);

    // 6. Customer cancels booking -> seats restored from 7 to 10
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.booking.status).toBe('CANCELLED');
    expect(cancelRes.body.data.event.seatsAvailable).toBe(10);

    // 7. Admin adds 25 seats -> 35 seats available
    const addSeatsRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ seats: 25 });
    expect(addSeatsRes.status).toBe(200);
    expect(addSeatsRes.body.data.event.seatsAvailable).toBe(35);

    // 8. Admin soft-deletes event -> catalogue hides it, historical booking remains intact
    const delRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(delRes.status).toBe(200);

    const myBookingsAfterDelete = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(myBookingsAfterDelete.status).toBe(200);
    expect(myBookingsAfterDelete.body.data.bookings).toHaveLength(1);

    const rebookDeleted = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 1 });
    expect(rebookDeleted.status).toBe(404);
  });

  it('allows ADMIN to optionally list past events via includePast=true while hiding them from CUSTOMER', async () => {
    const admin = await createTestUser({ role: Role.ADMIN });
    const customer = await createTestUser({ role: Role.CUSTOMER });

    await prisma.event.create({
      data: {
        eventCode: 'VNV-PAST-901',
        name: 'Archived Past Concert',
        venue: 'Pune',
        category: 'Concert',
        dateTime: new Date(Date.now() - 48 * 60 * 60 * 1000),
        ticketPricePaise: inrToPaise(500),
        seatsAvailable: 10,
      },
    });

    const customerRes = await request(app)
      .get('/api/events?includePast=true')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(customerRes.status).toBe(200);
    expect(customerRes.body.data.events).toHaveLength(0);

    const adminRes = await request(app)
      .get('/api/events?includePast=true')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data.events).toHaveLength(1);
    expect(adminRes.body.data.events[0].eventCode).toBe('VNV-PAST-901');
  });
});
