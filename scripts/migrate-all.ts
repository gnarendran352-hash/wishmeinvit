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
  console.log('STARTING PHASE 3 MIGRATION\n===========================');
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
  console.log('\n--- Verification Report ---');
  console.log('Categories:', await prisma.templateCategory.count());
  console.log('Settings:', await prisma.systemSetting.count());
  console.log('Users:', await prisma.user.count());
  console.log('Templates:', await prisma.template.count());
  console.log('Invitations:', await prisma.invitation.count());
  console.log('Orders:', await prisma.order.count());
}

migrateAll().catch(console.error).finally(() => process.exit(0));