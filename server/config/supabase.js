import { createClient } from '@supabase/supabase-js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { env } from './env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_UPLOADS_DIR = path.resolve(__dirname, '../uploads');

let supabaseAdmin = null;

export function getSupabaseAdmin() {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    return null;
  }
  if (!supabaseAdmin) {
    supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseAdmin;
}

/**
 * Uploads an image buffer to Supabase Storage when configured,
 * otherwise stores safely in local /uploads and returns the public path.
 */
export async function uploadBannerImage(file) {
  if (!file) return null;

  const ext = path.extname(file.originalname || '.jpg').toLowerCase() || '.jpg';
  const safeName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
  const client = getSupabaseAdmin();

  if (client) {
    const objectPath = `banners/${safeName}`;
    const { error } = await client.storage
      .from(env.supabaseBucket)
      .upload(objectPath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (error) {
      throw new Error(`Supabase storage upload failed: ${error.message}`);
    }

    const { data } = client.storage.from(env.supabaseBucket).getPublicUrl(objectPath);
    return data.publicUrl;
  }

  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_UPLOADS_DIR, safeName), file.buffer);
  return `/uploads/${safeName}`;
}
