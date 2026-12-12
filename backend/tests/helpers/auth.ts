import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../../src/config/prisma';
import { signAuthToken } from '../../src/utils/jwt';

export interface SeededTestUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  token: string;
}

export async function createTestUser(options?: {
  name?: string;
  email?: string;
  password?: string;
  role?: Role;
}): Promise<SeededTestUser> {
  const role = options?.role ?? Role.CUSTOMER;
  const suffix = Math.random().toString(36).slice(2, 8);
  const name = options?.name ?? `Test ${role} ${suffix}`;
  const email = (
    options?.email ?? `${role.toLowerCase()}-${suffix}@example.com`
  ).toLowerCase();
  const password = options?.password ?? 'Password123!';
  const passwordHash = await bcrypt.hash(password, 4);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
    },
  });

  const token = signAuthToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    token,
  };
}
