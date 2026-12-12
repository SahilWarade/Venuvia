import { Role } from '@prisma/client';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { resetClock, setClock } from '../../src/utils/clock';
import { inrToPaise } from '../../src/utils/money';
import { createTestUser } from '../helpers/auth';
import { resetDatabase } from '../helpers/db';

describe('GET /api/events & GET /api/events/search', () => {
  const app = createApp();
  const baseNow = new Date('2027-01-01T10:00:00.000Z');

  beforeEach(async () => {
    await resetDatabase();
    setClock(() => baseNow);
  });

  afterEach(() => {
    resetClock();
  });

  async function seedSampleEvents() {
    await prisma.event.createMany({
      data: [
        {
          eventCode: 'VNV-PAST-001',
          name: 'Past Symphony Night',
          venue: 'Mumbai, Maharashtra',
          category: 'Concert',
          dateTime: new Date('2026-12-30T18:00:00.000Z'),
          ticketPricePaise: inrToPaise(800),
          seatsAvailable: 50,
        },
        {
          eventCode: 'VNV-DEL-001',
          name: 'Deleted Tech Expo',
          venue: 'Bengaluru, Karnataka',
          category: 'Conference',
          dateTime: new Date('2027-02-10T10:00:00.000Z'),
          ticketPricePaise: inrToPaise(1500),
          seatsAvailable: 100,
          deletedAt: new Date('2026-12-31T00:00:00.000Z'),
        },
        {
          eventCode: 'VNV-CON-001',
          name: 'Pune Music Festival',
          venue: 'Pune, Maharashtra',
          category: 'Concert',
          dateTime: new Date('2027-02-15T18:30:00.000Z'),
          ticketPricePaise: inrToPaise(999),
          seatsAvailable: 150,
        },
        {
          eventCode: 'VNV-DEV-002',
          name: 'Bengaluru Developer Summit',
          venue: 'Bengaluru, Karnataka',
          category: 'Conference',
          dateTime: new Date('2027-03-10T09:00:00.000Z'),
          ticketPricePaise: inrToPaise(2499),
          seatsAvailable: 300,
        },
        {
          eventCode: 'VNV-COM-003',
          name: 'Mumbai Stand-Up Comedy Night',
          venue: 'Mumbai, Maharashtra',
          category: 'Comedy',
          dateTime: new Date('2027-01-20T20:00:00.000Z'),
          ticketPricePaise: inrToPaise(499),
          seatsAvailable: 80,
        },
      ],
    });
  }

  it('requires authentication for listing and searching events', async () => {
    const listRes = await request(app).get('/api/events');
    expect(listRes.status).toBe(401);

    const searchRes = await request(app).get('/api/events/search?name=Pune');
    expect(searchRes.status).toBe(401);
  });

  it('lists only upcoming non-deleted events ordered chronologically', async () => {
    await seedSampleEvents();
    const customer = await createTestUser({ role: Role.CUSTOMER });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${customer.token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const codes = res.body.data.events.map(
      (e: { eventCode: string }) => e.eventCode
    );
    expect(codes).toEqual(['VNV-COM-003', 'VNV-CON-001', 'VNV-DEV-002']);
  });

  it('searches events by name and venue', async () => {
    await seedSampleEvents();
    const customer = await createTestUser({ role: Role.CUSTOMER });

    const byName = await request(app)
      .get('/api/events/search?name=music')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(byName.status).toBe(200);
    expect(byName.body.data.events).toHaveLength(1);
    expect(byName.body.data.events[0].eventCode).toBe('VNV-CON-001');

    const byVenue = await request(app)
      .get('/api/events/search?venue=mumbai')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(byVenue.status).toBe(200);
    expect(byVenue.body.data.events).toHaveLength(1);
    expect(byVenue.body.data.events[0].eventCode).toBe('VNV-COM-003');
  });

  it('filters events by category, date range, price range, and combined filters', async () => {
    await seedSampleEvents();
    const customer = await createTestUser({ role: Role.CUSTOMER });

    const byCategory = await request(app)
      .get('/api/events/search?category=Conference')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(byCategory.status).toBe(200);
    expect(byCategory.body.data.events).toHaveLength(1);
    expect(byCategory.body.data.events[0].eventCode).toBe('VNV-DEV-002');

    const byDateRange = await request(app)
      .get('/api/events/search?startDate=2027-02-01&endDate=2027-02-28')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(byDateRange.status).toBe(200);
    expect(byDateRange.body.data.events).toHaveLength(1);
    expect(byDateRange.body.data.events[0].eventCode).toBe('VNV-CON-001');

    const byPriceRange = await request(app)
      .get('/api/events/search?minPrice=400&maxPrice=1200')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(byPriceRange.status).toBe(200);
    expect(byPriceRange.body.data.events).toHaveLength(2);

    const combined = await request(app)
      .get(
        '/api/events/search?venue=Maharashtra&category=Concert&minPrice=500&maxPrice=1500&startDate=2027-02-01'
      )
      .set('Authorization', `Bearer ${customer.token}`);
    expect(combined.status).toBe(200);
    expect(combined.body.data.events).toHaveLength(1);
    expect(combined.body.data.events[0].eventCode).toBe('VNV-CON-001');
  });

  it('rejects invalid date ranges and price ranges with 400', async () => {
    const customer = await createTestUser({ role: Role.CUSTOMER });

    const badDates = await request(app)
      .get('/api/events/search?startDate=2027-05-01&endDate=2027-04-01')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(badDates.status).toBe(400);
    expect(badDates.body.error.code).toBe('VALIDATION_ERROR');

    const badPrices = await request(app)
      .get('/api/events/search?minPrice=2000&maxPrice=500')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(badPrices.status).toBe(400);
    expect(badPrices.body.error.code).toBe('VALIDATION_ERROR');

    const nonNumeric = await request(app)
      .get('/api/events/search?minPrice=abc')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(nonNumeric.status).toBe(400);
  });
});
