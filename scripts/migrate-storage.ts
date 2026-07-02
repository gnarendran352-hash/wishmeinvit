/* =============================================
   MIGRATE SUPABASE STORAGE → LOCAL FILESYSTEM
   Downloads all files from Supabase Storage bucket
   "templates" and saves them to public/uploads/
   ============================================= */

import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import * as dotenv from "dotenv";

dotenv.config({ path: path.join(__dirname, "..", ".env.local") });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const BUCKET = "templates";
const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON);

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

async function listAllFiles(prefix = ""): Promise<string[]> {
  const all: string[] = [];
  const { data, error } = await supabase.storage.from(BUCKET).list(prefix, { limit: 1000 });
  if (error) {
    console.error(`Error listing ${prefix || BUCKET}:`, error.message);
    return all;
  }

  for (const item of data ?? []) {
    // Skip directory entries (folders show up with trailing slash or as size 0)
    if (item.name.endsWith("/")) continue;
    
    const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
    all.push(fullPath);

    // Check if this item is a subfolder by trying to list it
    try {
      const subFiles = await listAllFiles(fullPath);
      all.push(...subFiles);
    } catch {
      // Not a folder, that's fine
    }
  }

  return all;
}

async function downloadFile(storagePath: string): Promise<Buffer | null> {
  const { data, error } = await supabase.storage.from(BUCKET).download(storagePath);
  if (error || !data) {
    console.error(`  ❌ Failed to download ${storagePath}:`, error?.message ?? "no data");
    return null;
  }
  return Buffer.from(await data.arrayBuffer());
}

async function migrate(): Promise<void> {
  console.log("=== SUPABASE STORAGE → LOCAL MIGRATION ===\n");
  console.log(`Source: ${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/`);
  console.log(`Target: ${UPLOAD_ROOT}\n`);

  let totalFiles = 0;
  let migratedFiles = 0;
  let failedFiles = 0;
  let totalBytes = 0;

  // List all template UUID folders first
  const { data: rootItems } = await supabase.storage.from(BUCKET).list("", { limit: 1000 });
  const folders = (rootItems ?? []).filter(item => !item.name.endsWith("/") && item.name.length === 36);
  
  console.log(`Found ${folders.length} template folders in bucket "${BUCKET}"\n`);

  for (const folder of folders) {
    const folderPath = folder.name;
    console.log(`\n--- Template: ${folderPath} ---`);

    // List files in this folder
    const { data: files } = await supabase.storage.from(BUCKET).list(folderPath, { limit: 100 });
    
    for (const file of files ?? []) {
      if (file.name.endsWith("/")) continue; // skip subdirectories for now
      
      const storagePath = `${folderPath}/${file.name}`;
      totalFiles++;
      console.log(`[${totalFiles}] ${storagePath}`);

      const buffer = await downloadFile(storagePath);
      if (!buffer) {
        failedFiles++;
        continue;
      }

      // Save to local
      const localPath = path.join(UPLOAD_ROOT, storagePath);
      ensureDir(path.dirname(localPath));
      fs.writeFileSync(localPath, buffer);
      totalBytes += buffer.length;
      migratedFiles++;

      console.log(`   ✅ ${(buffer.length / 1024).toFixed(1)} KB`);
    }

    // List subdirectories (like assets/)
    for (const file of files ?? []) {
      if (!file.name.endsWith("/")) continue;
      
      const subDir = `${folderPath}/${file.name}`;
      const { data: subFiles } = await supabase.storage.from(BUCKET).list(subDir, { limit: 1000 });
      
      for (const subFile of subFiles ?? []) {
        if (subFile.name.endsWith("/")) continue;
        
        const storagePath = `${subDir}${subFile.name}`;
        totalFiles++;
        console.log(`[${totalFiles}] ${storagePath}`);

        const buffer = await downloadFile(storagePath);
        if (!buffer) {
          failedFiles++;
          continue;
        }

        const localPath = path.join(UPLOAD_ROOT, storagePath);
        ensureDir(path.dirname(localPath));
        fs.writeFileSync(localPath, buffer);
        totalBytes += buffer.length;
        migratedFiles++;

        console.log(`   ✅ ${(buffer.length / 1024).toFixed(1)} KB`);
      }
    }
  }

  console.log("\n=== MIGRATION SUMMARY ===");
  console.log(`Total files:      ${totalFiles}`);
  console.log(`Migrated:         ${migratedFiles}`);
  console.log(`Failed:           ${failedFiles}`);
  console.log(`Total size:       ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Target directory: ${UPLOAD_ROOT}`);
}

migrate().catch(e => {
  console.error("Fatal:", e.message);
  process.exit(1);
});
