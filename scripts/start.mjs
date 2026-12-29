import { spawn, spawnSync } from 'node:child_process';
import process from 'node:process';
import { existsSync, renameSync } from 'node:fs';
import path from 'node:path';

const hasManagedDatabase = Boolean(process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER);
if (hasManagedDatabase || process.env.DATABASE_URL) {
  const migration = spawnSync('./node_modules/.bin/prisma', ['migrate', 'deploy'], { stdio: 'inherit', env: process.env });
  if (migration.status !== 0) process.exit(migration.status ?? 1);

  // Move legacy JSON account records into MySQL on the first boot that still
  // has them. Runs only when the folder exists; renames it afterwards so the
  // import is not repeated on every restart.
  const accountsFolder = process.env.EOI_ACCOUNT_DATA_DIR
    ? path.join(process.env.EOI_ACCOUNT_DATA_DIR, 'users')
    : path.join(process.cwd(), '.data', 'accounts', 'users');
  if (existsSync(accountsFolder)) {
    console.log(`Importing legacy account records from ${accountsFolder}...`);
    const imported = spawnSync('./node_modules/.bin/tsx', ['scripts/import-accounts.ts', '--if-empty', accountsFolder], { stdio: 'inherit', env: process.env });
    if (imported.status === 0) {
      try {
        renameSync(accountsFolder, accountsFolder + '.imported');
        console.log(`Renamed ${accountsFolder} to ${accountsFolder}.imported`);
      } catch (error) {
        console.warn(`Could not rename ${accountsFolder}: ${error instanceof Error ? error.message : String(error)}`);
      }
    } else {
      console.warn(`Legacy account import failed (exit ${imported.status}); leaving folder in place.`);
    }
  }
} else {
  console.warn('No database credentials are configured; starting the site without database-backed routes.');
}

// Rebuild to pick up source changes
const build = spawnSync(process.execPath, ['scripts/build.mjs'], { stdio: 'inherit', env: { ...process.env, NODE_ENV: 'production' } });
if (build.status !== 0) process.exit(build.status ?? 1);
const runtimeEnv = { ...process.env, NODE_ENV: 'production' };
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--port', process.env.PORT || '3000', '--hostname', '0.0.0.0'], { stdio: 'inherit', env: runtimeEnv });
server.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));