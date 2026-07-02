import { adminDb, prisma } from './firebase-admin-setup';
export async function migrateTemplates() {
  console.log('--- Migrating Templates ---');
  const snap = await adminDb.collection('templates').get();
  let success = 0, failed = 0;
  for (const doc of snap.docs) {
    const data = doc.data();
    try {
      if (!data.slug) continue;
      
      // Find category
      let category = await prisma.templateCategory.findFirst({ where: { slug: data.category || 'default' } });
      if (!category) {
        category = await prisma.templateCategory.create({
          data: { name: data.category || 'Default', slug: data.category || 'default' }
        });
      }

      await prisma.template.upsert({
        where: { slug: data.slug },
        update: {
          title: data.name || data.title || 'Untitled',
          description: data.description,
          categoryId: category.id,
          price: data.price || 0,
          isPremium: data.isPremium || false,
          status: data.status === 'published' ? 'PUBLISHED' : 'DRAFT',
          downloads: data.usageCount || 0,
          views: data.viewCount || 0,
        },
        create: {
          id: doc.id,
          slug: data.slug,
          title: data.name || data.title || 'Untitled',
          description: data.description,
          categoryId: category.id,
          price: data.price || 0,
          isPremium: data.isPremium || false,
          status: data.status === 'published' ? 'PUBLISHED' : 'DRAFT',
          thumbnailUrl: data.thumbnailUrl || null,
          previewUrl: data.previewUrl || null,
          downloads: data.usageCount || 0,
          views: data.viewCount || 0,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        }
      });
      success++;
    } catch (e) {
      console.error(e);
      failed++;
    }
  }
  console.log(`Migrated ${success} templates, ${failed} failed.\n`);
}
if (require.main === module) migrateTemplates().catch(console.error).finally(() => process.exit(0));