import { afterEach, describe, expect, it } from 'vitest';
import { getEnv } from '../../src/config/env';

describe('Environment Configuration Validation', () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalDb = process.env.DATABASE_URL;

  afterEach(() => {
    process.env.JWT_SECRET = originalSecret;
    process.env.DATABASE_URL = originalDb;
  });

  it('returns validated environment config when required vars are valid', () => {
    const env = getEnv();
    expect(env.NODE_ENV).toBe('test');
    expect(env.DATABASE_URL).toContain('test.db');
  });

  it('throws a clear error when JWT_SECRET is too short', () => {
    process.env.JWT_SECRET = 'short';
    expect(() => getEnv()).toThrow(/Invalid environment configuration/);
  });
});
