import { spawnSync } from 'node:child_process';
import 'dotenv/config';

const sourceUrl = process.env.DATABASE_URL;
if (!sourceUrl) {
  throw new Error('DATABASE_URL must be set in apps/api/.env');
}

const testUrl = new URL(sourceUrl);
if (
  !['postgres:', 'postgresql:'].includes(testUrl.protocol) ||
  !['localhost', '127.0.0.1', '::1'].includes(testUrl.hostname)
) {
  throw new Error(
    'API end-to-end tests only run against a local PostgreSQL server',
  );
}

testUrl.pathname = '/freight_forwarding_test';
testUrl.searchParams.set('schema', 'public');

const testEnvironment = {
  ...process.env,
  DATABASE_URL: testUrl.toString(),
  NODE_ENV: 'test',
};

for (const args of [
  ['run', 'db:migrate:test'],
  ['run', 'db:seed'],
  ['run', 'test:e2e:raw'],
]) {
  const result = spawnSync('npm', args, {
    cwd: process.cwd(),
    env: testEnvironment,
    stdio: 'inherit',
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`npm ${args.join(' ')} failed`);
  }
}
