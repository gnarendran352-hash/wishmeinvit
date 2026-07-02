const fs = require('fs');
const path = require('path');

const templates = {
  'migrate-settings.ts': `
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
  
  console.log(\`Migrated \${success} settings.\\n\`);
}
if (require.main === module) migrateSettings().catch(console.error).finally(() => process.exit(0));
`,

  'migrate-users.ts': `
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
        update: { email: data.email || \`\${doc.id}@migrated.invalid\`, displayName: data.displayName },
        create: {
          id: doc.id,
          firebaseUid: doc.id,
          email: data.email || \`\${doc.id}@migrated.invalid\`,
          displayName: data.displayName || null,
          photoUrl: data.photoURL || null,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        }
      });
      success++;
    } catch (e) { failed++; }
  }
  console.log(\`Migrated \${success} users, \${failed} failed.\\n\`);
}
if (require.main === module) migrateUsers().catch(console.error).finally(() => process.exit(0));
`,

  'migrate-admins.ts': `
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
      update: { email: data.email || \`admin_\${doc.id}@invalid.com\` },
      create: {
        id: doc.id,
        firebaseUid: doc.id,
        email: data.email || \`admin_\${doc.id}@invalid.com\`,
        roleId: role.id
      }
    });
    success++;
  }
  console.log(\`Migrated \${success} admins.\\n\`);
}
if (require.main === module) migrateAdmins().catch(console.error).finally(() => process.exit(0));
`,

  'migrate-templates.ts': `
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
  console.log(\`Migrated \${success} templates, \${failed} failed.\\n\`);
}
if (require.main === module) migrateTemplates().catch(console.error).finally(() => process.exit(0));
`,

  'migrate-pages.ts': `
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
  console.log(\`Migrated \${success} pages.\\n\`);
}
if (require.main === module) migratePages().catch(console.error).finally(() => process.exit(0));
`,

  'migrate-blog.ts': `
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
  console.log(\`Migrated \${success} blog posts.\\n\`);
}
if (require.main === module) migrateBlog().catch(console.error).finally(() => process.exit(0));
`,

  'migrate-invitations.ts': `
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
      if (!user) user = await prisma.user.create({ data: { firebaseUid: data.userId, email: \`\${data.userId}@migrated.invalid\` } });
      
      // Ensure template exists
      let template = await prisma.template.findUnique({ where: { id: data.templateId }});
      if (!template) {
         let cat = await prisma.templateCategory.findFirst();
         template = await prisma.template.create({ data: { id: data.templateId, title: 'Migrated Template', slug: \`migrated-\${data.templateId}\`, categoryId: cat!.id }});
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
  console.log(\`Migrated \${success} invitations, \${failed} failed.\\n\`);
}
if (require.main === module) migrateInvitations().catch(console.error).finally(() => process.exit(0));
`,

  'migrate-orders.ts': `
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
  console.log(\`Migrated \${success} orders, \${failed} failed.\\n\`);
}
if (require.main === module) migrateOrders().catch(console.error).finally(() => process.exit(0));
`,

  'migrate-all.ts': `
import { migrateCategories } from './migrate-categories';
import { migrateSettings } from './migrate-settings';
import { migrateUsers } from './migrate-users';
import { migrateAdmins } from './migrate-admins';
import { migrateTemplates } from './migrate-templates';
import { migratePages } from './migrate-pages';
import { migrateBlog } from './migrate-blog';
import { migrateInvitations } from './migrate-invitations';
import { migrateOrders } from './migrate-orders';
import { prisma } from './firebase-admin-setup';

async function migrateAll() {
  console.log('STARTING PHASE 3 MIGRATION\\n===========================');
  await migrateCategories();
  await migrateSettings();
  await migrateUsers();
  await migrateAdmins();
  await migrateTemplates();
  await migratePages();
  await migrateBlog();
  await migrateInvitations();
  await migrateOrders();
  console.log('MIGRATION COMPLETE!');
  
  // Verification
  console.log('\\n--- Verification Report ---');
  console.log('Categories:', await prisma.templateCategory.count());
  console.log('Settings:', await prisma.systemSetting.count());
  console.log('Users:', await prisma.user.count());
  console.log('Templates:', await prisma.template.count());
  console.log('Invitations:', await prisma.invitation.count());
  console.log('Orders:', await prisma.order.count());
}

migrateAll().catch(console.error).finally(() => process.exit(0));
`
};

for (const [filename, content] of Object.entries(templates)) {
  fs.writeFileSync(path.join(__dirname, filename), content.trim());
}
console.log('All migration scripts generated successfully.');
