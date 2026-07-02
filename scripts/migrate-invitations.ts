import { adminDb, prisma } from './firebase-admin-setup';
export async function migrateInvitations() {
  console.log('--- Migrating Invitations ---');
  const snap = await adminDb.collection('invitations').get();
  let success = 0, failed = 0;
  for (const doc of snap.docs) {
    const data = doc.data();
    try {
      if (!data.userId || !data.templateId) continue;
      
      // Ensure user exists
      let user = await prisma.user.findUnique({ where: { firebaseUid: data.userId }});
      if (!user) user = await prisma.user.create({ data: { firebaseUid: data.userId, email: `${data.userId}@migrated.invalid` } });
      
      // Ensure template exists
      let template = await prisma.template.findUnique({ where: { id: data.templateId }});
      if (!template) {
         let cat = await prisma.templateCategory.findFirst();
         template = await prisma.template.create({ data: { id: data.templateId, title: 'Migrated Template', slug: `migrated-${data.templateId}`, categoryId: cat!.id }});
      }

      await prisma.invitation.create({
        data: {
          id: doc.id,
          userId: user.id,
          templateId: template.id,
          slug: data.slug || doc.id,
          brideName: data.brideName || null,
          groomName: data.groomName || null,
          eventDate: data.eventDate?.toDate() || null,
          status: 'PUBLISHED',
          createdAt: data.createdAt?.toDate() || new Date(),
        }
      });
      success++;
    } catch (e) {
      failed++;
    }
  }
  console.log(`Migrated ${success} invitations, ${failed} failed.\n`);
}
if (require.main === module) migrateInvitations().catch(console.error).finally(() => process.exit(0));