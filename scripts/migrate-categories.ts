import { adminDb, prisma } from './firebase-admin-setup';

export async function migrateCategories() {
  console.log('--- Migrating Template Categories ---');
  const startTime = Date.now();
  const snapshot = await adminDb.collection('categories').get();
  
  console.log(`Found ${snapshot.size} categories in Firestore.`);
  
  let success = 0;
  let skipped = 0;
  let failed = 0;

  for (const doc of snapshot.docs) {
    const data = doc.data();
    try {
      if (!data.slug || !data.name) {
        console.warn(`Skipping category ${doc.id}: Missing slug or name.`);
        skipped++;
        continue;
      }

      const createdAt = data.createdAt?.toDate() || new Date();
      const updatedAt = data.updatedAt?.toDate() || new Date();

      await prisma.templateCategory.upsert({
        where: { slug: data.slug },
        update: {
          name: data.name,
          description: data.description || null,
          updatedAt,
        },
        create: {
          id: doc.id, // Preserve Firestore ID
          name: data.name,
          slug: data.slug,
          description: data.description || null,
          createdAt,
          updatedAt,
        }
      });
      
      success++;
    } catch (error) {
      console.error(`Failed to migrate category ${doc.id}:`, error);
      failed++;
    }
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`Done! Success: ${success}, Skipped: ${skipped}, Failed: ${failed}. Time: ${duration}s\n`);
}

// Allow running directly
if (require.main === module) {
  migrateCategories().catch(console.error).finally(() => process.exit(0));
}
