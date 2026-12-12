import { prisma } from '../../src/config/prisma';

export function assertIsolatedTestDatabase(): void {
  const dbUrl = process.env.DATABASE_URL ?? '';
  if (process.env.NODE_ENV !== 'test' || !dbUrl.includes('test.db')) {
    throw new Error(
      `Blocked database reset outside isolated test environment (NODE_ENV=${process.env.NODE_ENV}, DATABASE_URL=${dbUrl}).`
    );
  }
}

export async function resetDatabase(): Promise<void> {
  assertIsolatedTestDatabase();
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}
