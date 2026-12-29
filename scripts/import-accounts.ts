// Import account records from the old JSON file store into MySQL.
// Usage: npx tsx scripts/import-accounts.ts [--if-empty] [folder]
// Default folder: $EOI_ACCOUNT_DATA_DIR/users or .data/accounts/users
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { db } from '../src/lib/db';
import { importAccountRecord, type UserAccountRecord } from '../src/lib/account-store';

async function main() {
  const args = process.argv.slice(2);
  const ifEmpty = args.includes('--if-empty');
  const folderArg = args.find((a) => a !== '--if-empty');
  const folder =
    folderArg ||
    (process.env.EOI_ACCOUNT_DATA_DIR
      ? path.join(process.env.EOI_ACCOUNT_DATA_DIR, 'users')
      : path.join(process.cwd(), '.data', 'accounts', 'users'));

  if (ifEmpty) {
    const count = await db.user.count();
    if (count > 0) {
      console.log(`MySQL already has ${count} user(s); skipping JSON import.`);
      return;
    }
  }
  let files: string[];
  try {
    files = (await fs.readdir(folder)).filter((name) => name.endsWith('.json'));
  } catch {
    console.log(`No account folder found at ${folder}`);
    return;
  }
  let imported = 0;
  let skipped = 0;
  for (const file of files) {
    try {
      const record = JSON.parse(await fs.readFile(path.join(folder, file), 'utf8')) as UserAccountRecord;
      if (!record || typeof record.id !== 'string' || typeof record.email !== 'string' || !record.profile) {
        skipped += 1;
        console.error(`Skipped ${file}: not an account record`);
        continue;
      }
      const result = await importAccountRecord(record);
      imported += 1;
      console.log(`${result.created ? 'Created' : 'Updated'} ${record.email} (${record.id})`);
    } catch (error) {
      skipped += 1;
      console.error(`Skipped ${file}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  console.log(`Done. Imported ${imported}, skipped ${skipped}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => db.$disconnect());
