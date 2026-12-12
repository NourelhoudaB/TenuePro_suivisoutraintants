import { NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/permissions';
import {
  getStorageProvider,
  sanitizeFileName,
  validateFile,
  type StorageBucket,
} from '@/lib/storage';

const VALID_BUCKETS: StorageBucket[] = [
  'tech-packs',
  'quality-photos',
  'subcontractor-documents',
  'production-photos',
];

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth();
  if (error) return error;

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const bucket = String(formData.get('bucket') || '') as StorageBucket;
    const prefix = String(formData.get('prefix') || 'general').replace(/[^a-zA-Z0-9_-]/g, '');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Fichier manquant' }, { status: 400 });
    }
    if (!VALID_BUCKETS.includes(bucket)) {
      return NextResponse.json({ error: 'Bucket invalide' }, { status: 400 });
    }

    // Subcontractors may only upload production photos
    if (user.role === 'SUBCONTRACTOR' && bucket !== 'production-photos') {
      return NextResponse.json(
        { error: 'Seules les photos de production sont autorisées pour ce rôle' },
        { status: 403 }
      );
    }

    const validation = validateFile(bucket, file.type, file.size);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = sanitizeFileName(file.name);
    const filePath = `${prefix}/${Date.now()}-${safeName}`;

    const storage = getStorageProvider();
    const result = await storage.upload(bucket, filePath, buffer, file.type);

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur upload';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
