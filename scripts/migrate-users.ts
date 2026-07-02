import { adminDb, prisma } from './firebase-admin-setup';
export async function migrateUsers() {
  console.log('--- Migrating Users ---');
  let success = 0, failed = 0;
  const usersSnap = await adminDb.collection('users').get();
  for (const doc of usersSnap.docs) {
    const data = doc.data();
    try {
      await prisma.user.upsert({
        where: { firebaseUid: doc.id },
        update: { email: data.email || `${doc.id}@migrated.invalid`, displayName: data.displayName },
        create: {
          id: doc.id,
          firebaseUid: doc.id,
          email: data.email || `${doc.id}@migrated.invalid`,
          displayName: data.displayName || null,
          photoUrl: data.photoURL || null,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        }
      });
      success++;
    } catch (e) { failed++; }
  }
  console.log(`Migrated ${success} users, ${failed} failed.\n`);
}
if (require.main === module) migrateUsers().catch(console.error).finally(() => process.exit(0));