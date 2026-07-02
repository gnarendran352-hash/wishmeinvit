import { adminDb, prisma } from './firebase-admin-setup';
export async function migratePages() {
  console.log('--- Migrating Pages ---');
  const snap = await adminDb.collection('pages').get();
  let success = 0;
  for (const doc of snap.docs) {
    const data = doc.data();
    if (!data.slug) continue;
    await prisma.page.upsert({
      where: { slug: data.slug },
      update: { title: data.title, content: data.content || '' },
      create: {
        id: doc.id,
        slug: data.slug,
        title: data.title || 'Untitled',
        content: data.content || '',
        status: data.published ? 'PUBLISHED' : 'DRAFT',
      }
    });
    success++;
  }
  console.log(`Migrated ${success} pages.\n`);
}
if (require.main === module) migratePages().catch(console.error).finally(() => process.exit(0));