import { adminDb, prisma } from './firebase-admin-setup';
export async function migrateBlog() {
  console.log('--- Migrating Blog ---');
  const snap = await adminDb.collection('posts').get();
  let success = 0;
  for (const doc of snap.docs) {
    const data = doc.data();
    if (!data.slug) continue;
    
    let category = await prisma.blogCategory.findFirst({ where: { slug: data.category || 'general' } });
    if (!category) {
      category = await prisma.blogCategory.create({ data: { name: data.category || 'General', slug: data.category || 'general' } });
    }

    await prisma.blog.upsert({
      where: { slug: data.slug },
      update: { title: data.title, content: data.content },
      create: {
        id: doc.id,
        slug: data.slug,
        title: data.title || 'Untitled',
        content: data.content || '',
        categoryId: category.id,
        status: data.published ? 'PUBLISHED' : 'DRAFT',
        featuredImage: data.featuredImage || null,
      }
    });
    success++;
  }
  console.log(`Migrated ${success} blog posts.\n`);
}
if (require.main === module) migrateBlog().catch(console.error).finally(() => process.exit(0));