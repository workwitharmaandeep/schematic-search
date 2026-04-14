import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { NextResponse } from 'next/server';

// 1. Parse the connection string securely
export const dynamic = 'force-dynamic';
const dbUrl = new URL(process.env.DATABASE_URL);

// 2. Set up the MariaDB adapter with SSL enabled for TiDB Serverless
const adapter = new PrismaMariaDb({
  host: dbUrl.hostname,
  port: Number(dbUrl.port) || 3306,
  user: dbUrl.username,
  password: decodeURIComponent(dbUrl.password),
  database: dbUrl.pathname.substring(1),
  ssl: true, // <-- Required for TiDB Cloud
  connectTimeout: 10000
});

// 3. Initialize Prisma with the adapter
const prisma = new PrismaClient({ adapter });

export async function GET(request) {
  // Extract the search query from the URL (e.g., /api/search?q=amplifier)
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q');

  if (!q) {
    return NextResponse.json({ error: 'Query is required' }, { status: 400 });
  }

  try {
    const results = await prisma.schematic.findMany({
      where: {
        title: {
          contains: q,
        },
      },
      take: 50, // Limit results for performance
    });

    return NextResponse.json(results);
  } catch (error) {
    console.error("API Database Error:", error);
    return NextResponse.json({ error: 'Database search failed' }, { status: 500 });
  }
}