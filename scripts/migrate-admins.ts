import { adminDb, prisma } from './firebase-admin-setup';
export async function migrateAdmins() {
  console.log('--- Migrating Admins ---');
  
  // Ensure SUPER_ADMIN role exists
  let role = await prisma.role.findFirst({ where: { name: 'SUPER_ADMIN' }});
  if (!role) {
    role = await prisma.role.create({ data: { name: 'SUPER_ADMIN', description: 'System Administrator' }});
  }

  const snap = await adminDb.collection('adminUsers').get();
  let success = 0;
  for (const doc of snap.docs) {
    const data = doc.data();
    await prisma.admin.upsert({
      where: { firebaseUid: doc.id },
      update: { email: data.email || `admin_${doc.id}@invalid.com` },
      create: {
        id: doc.id,
        firebaseUid: doc.id,
        email: data.email || `admin_${doc.id}@invalid.com`,
        roleId: role.id
      }
    });
    success++;
  }
  console.log(`Migrated ${success} admins.\n`);
}
if (require.main === module) migrateAdmins().catch(console.error).finally(() => process.exit(0));