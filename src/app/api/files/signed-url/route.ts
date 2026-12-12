import { NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/permissions';
import { getStorageProvider, type StorageBucket } from '@/lib/storage';

const VALID_BUCKETS: StorageBucket[] = [
  'tech-packs',
  'quality-photos',
  'subcontractor-documents',
  'production-photos',
];

export async function GET(request: Request) {
  const { error } = await requireApiAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get('bucket') as StorageBucket | null;
  const path = searchParams.get('path');

  if (!bucket || !VALID_BUCKETS.includes(bucket) || !path) {
    return NextResponse.json({ error: 'Paramètres bucket et path requis' }, { status: 400 });
  }

  try {
    const storage = getStorageProvider();
    const signedUrl = await storage.getSignedUrl(bucket, path, 3600);
    return NextResponse.json({ signedUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur URL signée';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
