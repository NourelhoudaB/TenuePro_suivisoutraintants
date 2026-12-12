import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const updateSubcontractorSchema = z.object({
  companyName: z.string().min(2).optional(),
  specialties: z.array(z.string()).min(1).optional(),
  matriculeFiscal: z.string().optional().nullable(),
  rne: z.string().optional().nullable(),
  contactName: z.string().min(2).optional(),
  contactPhone: z.string().min(6).optional(),
  contactEmail: z.string().email().optional().or(z.literal('')).nullable(),
  whatsappPhone: z.string().optional().nullable(),
  secondaryContact: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  governorate: z.string().min(2).optional(),
  rib: z.string().optional().nullable(),
  bankName: z.string().optional().nullable(),
  machinesCount: z.coerce.number().int().min(0).optional(),
  workersCount: z.coerce.number().int().min(0).optional(),
  dailyCapacityPieces: z.coerce.number().int().min(1).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'BLACKLISTED']).optional(),
  onboardingChecklist: z.record(z.boolean()).optional(),
  notes: z.string().optional().nullable(),
});

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { error } = await requireApiAuth([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'QUALITY_CONTROLLER',
    'STOREKEEPER',
    'ACCOUNTANT',
  ]);
  if (error) return error;

  const sc = await prisma.subcontractor.findUnique({
    where: { id: params.id },
    include: {
      documents: { orderBy: { expiryDate: 'asc' } },
      orders: {
        include: { productModel: true },
        orderBy: { createdAt: 'desc' },
        take: 30,
      },
      inspections: {
        include: { order: true, inspector: { select: { name: true } } },
        orderBy: { inspectedAt: 'desc' },
        take: 20,
      },
      invoices: {
        include: { payments: true },
        orderBy: { issueDate: 'desc' },
        take: 20,
      },
      priceLists: {
        include: { productModel: true },
      },
    },
  });

  if (!sc) {
    return NextResponse.json({ error: 'Sous-traitant introuvable' }, { status: 404 });
  }
  return NextResponse.json(sc);
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireApiAuth(['ADMIN', 'PRODUCTION_MANAGER']);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = updateSubcontractorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = await prisma.subcontractor.update({
    where: { id: params.id },
    data: {
      ...parsed.data,
      contactEmail: parsed.data.contactEmail === '' ? null : parsed.data.contactEmail,
    },
  });

  await createAuditLog({
    userId: user.id,
    action: parsed.data.status ? `CHANGE_STATUS_${parsed.data.status}` : 'UPDATE_SUBCONTRACTOR',
    entityType: 'Subcontractor',
    entityId: updated.id,
    details: parsed.data,
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireApiAuth(['ADMIN']);
  if (error) return error;

  await prisma.subcontractor.delete({ where: { id: params.id } });
  await createAuditLog({
    userId: user.id,
    action: 'DELETE_SUBCONTRACTOR',
    entityType: 'Subcontractor',
    entityId: params.id,
  });
  return NextResponse.json({ deleted: true });
}
