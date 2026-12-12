import { execSync } from 'node:child_process';
import path from 'node:path';
import dotenv from 'dotenv';

export function setup(): void {
  const backendRoot = path.resolve(__dirname, '..');
  dotenv.config({ path: path.join(backendRoot, '.env.test'), override: true });

  const dbUrl = process.env.DATABASE_URL ?? '';
  if (!dbUrl.includes('test.db')) {
    throw new Error(
      `Refusing to run test globalSetup against non-test database: "${dbUrl}"`
    );
  }

  execSync('npx prisma migrate deploy', {
    cwd: backendRoot,
    env: { ...process.env, DATABASE_URL: dbUrl },
    stdio: 'pipe',
  });
}
