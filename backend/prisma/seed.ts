import 'dotenv/config';
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { inrToPaise } from '../src/utils/money';

const prisma = new PrismaClient();

function daysFromNow(days: number, hourUtc = 13): Date {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date;
}

const SAMPLE_EVENTS = [
  {
    eventCode: 'VNV-CON-001',
    name: 'Pune Music Festival',
    venue: 'Balewadi Open Arena, Pune',
    category: 'Concert',
    daysAhead: 12,
    ticketPriceInr: 999,
    seatsAvailable: 180,
    description:
      'An electrifying outdoor live music showcase featuring indie bands, acoustic sets, and orchestral fusion.',
  },
  {
    eventCode: 'VNV-CNF-002',
    name: 'Bengaluru Developer Summit',
    venue: 'KTPO Convention Centre, Bengaluru',
    category: 'Conference',
    daysAhead: 21,
    ticketPriceInr: 2499,
    seatsAvailable: 320,
    description:
      'Full-day engineering summit covering distributed systems, modern web architecture, and software craftsmanship.',
  },
  {
    eventCode: 'VNV-COM-003',
    name: 'Mumbai Stand-Up Comedy Night',
    venue: 'Canvas Laugh Club, Mumbai',
    category: 'Comedy',
    daysAhead: 7,
    ticketPriceInr: 699,
    seatsAvailable: 8,
    description:
      'Late-evening stand-up showcase featuring five headlining comedians. Limited seats remaining.',
  },
  {
    eventCode: 'VNV-CNF-004',
    name: 'Hyderabad Startup Conference',
    venue: 'HICC Novotel, Hyderabad',
    category: 'Conference',
    daysAhead: 30,
    ticketPriceInr: 1799,
    seatsAvailable: 140,
    description:
      'Founders, product builders, and investors gather for product demos, founder firesides, and networking.',
  },
  {
    eventCode: 'VNV-THE-005',
    name: 'Delhi Theatre Experience',
    venue: 'Kamani Auditorium, New Delhi',
    category: 'Theatre',
    daysAhead: 16,
    ticketPriceInr: 850,
    seatsAvailable: 0,
    description:
      'Critically acclaimed contemporary stage production with live classical accompaniment (currently sold out).',
  },
  {
    eventCode: 'VNV-WKS-006',
    name: 'Ahmedabad Tech Expo',
    venue: 'Mahatma Mandir, Gandhinagar',
    category: 'Workshop',
    daysAhead: 25,
    ticketPriceInr: 599,
    seatsAvailable: 95,
    description:
      'Hands-on robotics, hardware prototyping, and cloud architecture workshops for makers and engineers.',
  },
  {
    eventCode: 'VNV-FST-007',
    name: 'Goa Sunset Music Festival',
    venue: 'Vagator Hilltop, Goa',
    category: 'Festival',
    daysAhead: 42,
    ticketPriceInr: 1999,
    seatsAvailable: 250,
    description:
      'Three stages of sunset electronic, acoustic, and world music overlooking the Arabian Sea.',
  },
  {
    eventCode: 'VNV-FST-008',
    name: 'Nagpur Food and Culture Festival',
    venue: 'Chitnavis Centre, Nagpur',
    category: 'Festival',
    daysAhead: 19,
    ticketPriceInr: 399,
    seatsAvailable: 220,
    description:
      'Regional culinary pop-ups, artisan crafts, and folk performances celebrating central Indian heritage.',
  },
];

async function seed(): Promise<void> {
  const name = process.env.SEED_ADMIN_NAME?.trim();
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      'SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, and SEED_ADMIN_PASSWORD must be set in environment variables.'
    );
  }

  if (password.length < 8) {
    throw new Error(
      'SEED_ADMIN_PASSWORD must be at least 8 characters long.'
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      role: Role.ADMIN,
    },
    create: {
      name,
      email,
      passwordHash,
      role: Role.ADMIN,
    },
  });

  for (const item of SAMPLE_EVENTS) {
    await prisma.event.upsert({
      where: { eventCode: item.eventCode },
      update: {
        name: item.name,
        venue: item.venue,
        category: item.category,
        dateTime: daysFromNow(item.daysAhead),
        ticketPricePaise: inrToPaise(item.ticketPriceInr),
        seatsAvailable: item.seatsAvailable,
        description: item.description,
        deletedAt: null,
      },
      create: {
        eventCode: item.eventCode,
        name: item.name,
        venue: item.venue,
        category: item.category,
        dateTime: daysFromNow(item.daysAhead),
        ticketPricePaise: inrToPaise(item.ticketPriceInr),
        seatsAvailable: item.seatsAvailable,
        description: item.description,
      },
    });
  }

  console.log(
    `Seeded administrator (${admin.email}) and ${SAMPLE_EVENTS.length} sample events.`
  );
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
