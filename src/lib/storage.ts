import { createClient, SupabaseClient } from '@supabase/supabase-js';

export type StorageBucket =
  | 'tech-packs'
  | 'quality-photos'
  | 'subcontractor-documents'
  | 'production-photos';

export const ALLOWED_MIME_TYPES: Record<StorageBucket, string[]> = {
  'tech-packs': ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
  'quality-photos': ['image/jpeg', 'image/png', 'image/webp'],
  'subcontractor-documents': ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
  'production-photos': ['image/jpeg', 'image/png', 'image/webp'],
};

export const MAX_FILE_SIZES: Record<StorageBucket, number> = {
  'tech-packs': 10 * 1024 * 1024, // 10 MB
  'quality-photos': 3 * 1024 * 1024, // 3 MB
  'subcontractor-documents': 5 * 1024 * 1024, // 5 MB
  'production-photos': 3 * 1024 * 1024, // 3 MB
};

export interface UploadResult {
  path: string;
  bucket: StorageBucket;
  size: number;
  mimeType: string;
}

export interface StorageProvider {
  upload(
    bucket: StorageBucket,
    filePath: string,
    fileBuffer: Buffer,
    mimeType: string
  ): Promise<UploadResult>;
  getSignedUrl(bucket: StorageBucket, filePath: string, expiresInSeconds?: number): Promise<string>;
  delete(bucket: StorageBucket, filePath: string): Promise<void>;
}

export function validateFile(
  bucket: StorageBucket,
  mimeType: string,
  size: number
): { valid: boolean; error?: string } {
  const allowedTypes = ALLOWED_MIME_TYPES[bucket];
  if (!allowedTypes.includes(mimeType)) {
    return {
      valid: false,
      error: `Type de fichier non autorisé (${mimeType}). Autorisés: ${allowedTypes.join(', ')}`,
    };
  }
  const maxSize = MAX_FILE_SIZES[bucket];
  if (size > maxSize) {
    return {
      valid: false,
      error: `Fichier trop volumineux (${(size / 1024 / 1024).toFixed(1)} Mo). Maximum: ${maxSize / 1024 / 1024} Mo`,
    };
  }
  return { valid: true };
}

class SupabaseStorageProvider implements StorageProvider {
  private client: SupabaseClient | null = null;

  private getClient(): SupabaseClient {
    if (!this.client) {
      const url = process.env.SUPABASE_URL;
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!url || !key) {
        throw new Error(
          'SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis pour le stockage de fichiers.'
        );
      }
      this.client = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    }
    return this.client;
  }

  async upload(
    bucket: StorageBucket,
    filePath: string,
    fileBuffer: Buffer,
    mimeType: string
  ): Promise<UploadResult> {
    const validation = validateFile(bucket, mimeType, fileBuffer.length);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const supabase = this.getClient();
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, fileBuffer, {
        contentType: mimeType,
        upsert: true,
      });

    if (error) {
      throw new Error(`Erreur upload Supabase (${bucket}): ${error.message}`);
    }

    return {
      path: data.path,
      bucket,
      size: fileBuffer.length,
      mimeType,
    };
  }

  async getSignedUrl(
    bucket: StorageBucket,
    filePath: string,
    expiresInSeconds = 3600
  ): Promise<string> {
    const supabase = this.getClient();
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(filePath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      throw new Error(`Erreur génération URL signée (${bucket}): ${error?.message ?? 'inconnu'}`);
    }

    return data.signedUrl;
  }

  async delete(bucket: StorageBucket, filePath: string): Promise<void> {
    const supabase = this.getClient();
    const { error } = await supabase.storage.from(bucket).remove([filePath]);
    if (error) {
      throw new Error(`Erreur suppression Supabase (${bucket}): ${error.message}`);
    }
  }
}

let storageInstance: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  if (!storageInstance) {
    storageInstance = new SupabaseStorageProvider();
  }
  return storageInstance;
}

export function sanitizeFileName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .toLowerCase();
}
