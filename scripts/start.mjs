import { spawn, spawnSync } from 'node:child_process';
import process from 'node:process';

const hasManagedDatabase = Boolean(process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER);
if (hasManagedDatabase || process.env.DATABASE_URL) {
  const migration = spawnSync('./node_modules/.bin/prisma', ['migrate', 'deploy'], { stdio: 'inherit', env: process.env });
  if (migration.status !== 0) process.exit(migration.status ?? 1);
} else {
  console.warn('No database credentials are configured; starting the site without database-backed routes.');
}

const runtimeEnv = { ...process.env, NODE_ENV: 'production' };
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--port', process.env.PORT || '3000', '--hostname', '0.0.0.0'], { stdio: 'inherit', env: runtimeEnv });
server.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
