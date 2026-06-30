import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { supabase } from '@/lib/supabaseTemplates';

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
  ];

  const results: Record<string, { present: boolean, maskedValue: string }> = {};
  let missingCount = 0;

  expectedVars.forEach(key => {
    const val = process.env[key];
    if (val) {
      results[key] = {
        present: true,
        maskedValue: val.length > 5 ? \`\${val.substring(0, 3)}***\${val.substring(val.length - 2)}\` : '***'
      };
    } else {
      results[key] = {
        present: false,
        maskedValue: 'MISSING'
      };
      missingCount++;
    }
  });

  // Test Firebase Firestore Connection
  let firestoreStatus = "Not Tested";
  let firestoreError = null;
  try {
    const q = query(collection(db, 'settings'), limit(1));
    await getDocs(q);
    firestoreStatus = "Connected successfully";
  } catch (err: any) {
    firestoreStatus = "Connection Failed";
    firestoreError = err.message || err.toString();
  }

  // Test Supabase Connection
  let supabaseStatus = "Not Tested";
  let supabaseError = null;
  try {
    if (supabase) {
      const { error } = await supabase.from('templates').select('id').limit(1);
      if (error) throw error;
      supabaseStatus = "Connected successfully";
    } else {
      throw new Error("Supabase client not initialized.");
    }
  } catch (err: any) {
    supabaseStatus = "Connection Failed";
    supabaseError = err.message || err.toString();
  }

  const diagnostics = {
    timestamp: new Date().toISOString(),
    nodeVersion: process.version,
    envVarsMissing: missingCount,
    firestore: {
      status: firestoreStatus,
      error: firestoreError
    },
    supabase: {
      status: supabaseStatus,
      error: supabaseError
    },
    env: results,
  };

  return NextResponse.json(diagnostics);
}
