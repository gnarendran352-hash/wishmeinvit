import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import fs from 'fs';
import path from 'path';

export async function GET() {
  // A list of environment variables we expect to exist in production
  const expectedVars = [
    'NEXT_PUBLIC_FIREBASE_API_KEY',
    'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
    'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
    'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
    'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    'NEXT_PUBLIC_FIREBASE_APP_ID',
    'NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID',
    'FIREBASE_ADMIN_PROJECT_ID',
    'FIREBASE_ADMIN_CLIENT_EMAIL',
    'FIREBASE_ADMIN_PRIVATE_KEY',
    'CASHFREE_APP_ID',
    'CASHFREE_SECRET_KEY',
    'CASHFREE_ENV',
    'NEXT_PUBLIC_SITE_URL',
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'DATABASE_URL',
  ];

  const results: Record<string, { present: boolean, maskedValue: string }> = {};
  let missingCount = 0;

  expectedVars.forEach(key => {
    const val = process.env[key];
    if (val) {
      results[key] = {
        present: true,
        maskedValue: val.length > 5 ? `${val.substring(0, 3)}***${val.substring(val.length - 2)}` : '***'
      };
    } else {
      results[key] = {
        present: false,
        maskedValue: 'MISSING'
      };
      missingCount++;
    }
  });

  // Test Prisma (MySQL) Connection
  let dbStatus = "Not Tested";
  let dbError = null;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = "Connected successfully";
  } catch (err: any) {
    dbStatus = "Connection Failed";
    dbError = err.message || err.toString();
  }

  // Test Local Storage
  let storageStatus = "Not Tested";
  let storageError = null;
  try {
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (fs.existsSync(uploadsDir) && fs.statSync(uploadsDir).isDirectory()) {
      storageStatus = "Connected (local filesystem)";
    } else {
      storageStatus = "Directory missing";
    }
  } catch (err: any) {
    storageStatus = "Check Failed";
    storageError = err.message || err.toString();
  }

  const diagnostics = {
    timestamp: new Date().toISOString(),
    nodeVersion: process.version,
    envVarsMissing: missingCount,
    database: {
      status: dbStatus,
      error: dbError
    },
    storage: {
      status: storageStatus,
      error: storageError
    },
    env: results,
  };

  return NextResponse.json(diagnostics);
}
