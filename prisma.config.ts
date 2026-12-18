import 'dotenv/config';
import { defineConfig } from 'prisma/config';

const host = process.env.DB_HOST;
const user = process.env.DB_USER;
const password = process.env.DB_PASSWORD;
const database = process.env.DB_NAME;
const port = process.env.DB_PORT || '3306';
const databaseUrl = process.env.DATABASE_URL || (host && user && database
  ? `mysql://${encodeURIComponent(user)}:${encodeURIComponent(password || '')}@${host}:${port}/${encodeURIComponent(database)}`
  : 'mysql://root:root@127.0.0.1:3306/expressions_india');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  datasource: { url: databaseUrl },
});
