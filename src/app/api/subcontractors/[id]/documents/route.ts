import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const docSchema = z.object({
  type: z.enum(['RNE', 'PATENTE', 'CNSS', 'ASSURANCE', 'CONTRAT', 'RIB', 'OTHER']),
  title: z.string().min(2),
  filePath: z.string().min(1),
  fileSize: z.number().optional(),
  mimeType: z.string().optional(),
  expiryDate: z.string().optional().nullable(),
  verified: z.boolean().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireApiAuth(['ADMIN', 'PRODUCTION_MANAGER', 'ACCOUNTANT']);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = docSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données document invalides' }, { status: 400 });
  }

  const created = await prisma.subcontractorDocument.create({
    data: {
      subcontractorId: params.id,
      type: parsed.data.type,
      title: parsed.data.title,
      filePath: parsed.data.filePath,
      fileSize: parsed.data.fileSize,
      mimeType: parsed.data.mimeType,
      expiryDate: parsed.data.expiryDate ? new Date(parsed.data.expiryDate) : null,
      verified: parsed.data.verified ?? false,
    },
  });

  await createAuditLog({
    userId: user.id,
    action: 'ADD_SUBCONTRACTOR_DOCUMENT',
    entityType: 'SubcontractorDocument',
    entityId: created.id,
    details: { subcontractorId: params.id, type: created.type },
  });

  return NextResponse.json(created, { status: 201 });
}
