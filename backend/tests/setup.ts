import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '..', '.env.test'), override: true });

if (process.env.NODE_ENV !== 'test') {
  throw new Error('Tests must run with NODE_ENV=test');
}

const dbUrl = process.env.DATABASE_URL ?? '';
if (!dbUrl.includes('test.db')) {
  throw new Error(
    `Unsafe DATABASE_URL for tests ("${dbUrl}"). Expected an isolated test.db database.`
  );
}
