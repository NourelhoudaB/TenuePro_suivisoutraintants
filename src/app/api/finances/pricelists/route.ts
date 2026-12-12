import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const priceSchema = z.object({
  subcontractorId: z.string().min(1),
  productModelId: z.string().optional().nullable(),
  operation: z.string().min(2),
  unitPrice: z.coerce.number().positive(),
  notes: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth([
    'ADMIN',
    'ACCOUNTANT',
    'PRODUCTION_MANAGER',
  ]);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = priceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données tarif invalides' }, { status: 400 });
  }

  const created = await prisma.subcontractorPriceList.create({
    data: {
      subcontractorId: parsed.data.subcontractorId,
      productModelId: parsed.data.productModelId || null,
      operation: parsed.data.operation,
      unitPrice: parsed.data.unitPrice,
      notes: parsed.data.notes || null,
    },
  });

  await createAuditLog({
    userId: user.id,
    action: 'CREATE_PRICELIST',
    entityType: 'SubcontractorPriceList',
    entityId: created.id,
    details: { operation: created.operation, unitPrice: created.unitPrice },
  });

  return NextResponse.json(created, { status: 201 });
}
