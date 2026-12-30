import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '@/generated/prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
function createAdapter() {
  const directUrl = process.env.DATABASE_URL;
  const parsed = directUrl ? new URL(directUrl) : undefined;
  return new PrismaMariaDb({
    host: process.env.DB_HOST || parsed?.hostname || '127.0.0.1',
    port: Number(process.env.DB_PORT || parsed?.port || 3306),
    user: process.env.DB_USER || decodeURIComponent(parsed?.username || 'root'),
    password: process.env.DB_PASSWORD || decodeURIComponent(parsed?.password || 'root'),
    database: process.env.DB_NAME || decodeURIComponent(parsed?.pathname.slice(1) || 'expressions_india'),
    // Keep the pool small and do not hold idle connections open. The managed
    // database has a low connection limit shared by preview and publish apps.
    // Two connections per environment (4 total) stay inside that limit.
    connectionLimit: 2,
    minimumIdle: 0,
    idleTimeout: 30,
    acquireTimeout: 15000,
    connectTimeout: 10000,
  });
}
export const db = globalForPrisma.prisma ?? new PrismaClient({ adapter: createAdapter() });
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
