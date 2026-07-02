import { adminDb, prisma } from './firebase-admin-setup';
export async function migrateOrders() {
  console.log('--- Migrating Orders ---');
  const snap = await adminDb.collection('orders').get();
  let success = 0, failed = 0;
  for (const doc of snap.docs) {
    const data = doc.data();
    try {
      if (!data.userId || !data.templateId) continue;
      let user = await prisma.user.findUnique({ where: { firebaseUid: data.userId }});
      let template = await prisma.template.findUnique({ where: { id: data.templateId }});
      if (!user || !template) continue;

      await prisma.order.upsert({
        where: { orderNumber: doc.id },
        update: { paymentStatus: data.status === 'SUCCESS' ? 'SUCCESS' : 'PENDING' },
        create: {
          id: doc.id,
          orderNumber: doc.id,
          userId: user.id,
          templateId: template.id,
          amount: data.amount || 0,
          currency: 'INR',
          paymentStatus: data.status === 'SUCCESS' ? 'SUCCESS' : 'PENDING',
          createdAt: data.createdAt?.toDate() || new Date(),
        }
      });
      success++;
    } catch(e) { failed++; }
  }
  console.log(`Migrated ${success} orders, ${failed} failed.\n`);
}
if (require.main === module) migrateOrders().catch(console.error).finally(() => process.exit(0));