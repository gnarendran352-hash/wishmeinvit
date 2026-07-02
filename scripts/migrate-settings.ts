import { adminDb, prisma } from './firebase-admin-setup';
export async function migrateSettings() {
  console.log('--- Migrating Settings ---');
  let success = 0;
  
  // System settings
  const settingsSnap = await adminDb.collection('settings').get();
  for (const doc of settingsSnap.docs) {
    const data = doc.data();
    await prisma.systemSetting.upsert({
      where: { key: doc.id },
      update: { value: data },
      create: { key: doc.id, value: data, description: 'Imported from Firestore' }
    });
    success++;
  }
  
  console.log(`Migrated ${success} settings.\n`);
}
if (require.main === module) migrateSettings().catch(console.error).finally(() => process.exit(0));