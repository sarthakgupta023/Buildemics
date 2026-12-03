import "server-only";
import { PrismaClient } from "@prisma/client";

// Supabase transaction poolers require Prisma to avoid named prepared statements.
const configuredUrl = process.env.DATABASE_URL;
let datasourceUrl = configuredUrl;
if (configuredUrl) {
  const url = new URL(configuredUrl);
  if (url.hostname.includes("pooler.supabase.com") && url.port === "6543" && !url.searchParams.has("pgbouncer")) {
    url.searchParams.set("pgbouncer", "true");
    datasourceUrl = url.toString();
  }
}
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const db = globalForPrisma.prisma ?? new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined);
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
