import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const createSubcontractorSchema = z.object({
  code: z.string().min(2).max(30).optional(),
  companyName: z.string().min(2, 'Raison sociale requise'),
  specialties: z.array(z.string()).min(1, 'Au moins une spécialité'),
  matriculeFiscal: z.string().optional().nullable(),
  rne: z.string().optional().nullable(),
  contactName: z.string().min(2, 'Nom du contact requis'),
  contactPhone: z.string().min(6, 'Téléphone requis'),
  contactEmail: z.string().email().optional().or(z.literal('')).nullable(),
  whatsappPhone: z.string().optional().nullable(),
  secondaryContact: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  governorate: z.string().min(2, 'Gouvernorat requis'),
  rib: z.string().optional().nullable(),
  bankName: z.string().optional().nullable(),
  machinesCount: z.coerce.number().int().min(0).default(0),
  workersCount: z.coerce.number().int().min(0).default(0),
  dailyCapacityPieces: z.coerce.number().int().min(1).default(50),
  notes: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const { user, error } = await requireApiAuth([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'QUALITY_CONTROLLER',
    'STOREKEEPER',
    'ACCOUNTANT',
  ]);
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const governorate = searchParams.get('governorate');
  const specialty = searchParams.get('specialty');
  const minScore = searchParams.get('minScore');

  const where: Record<string, unknown> = {};
  if (status && ['ACTIVE', 'SUSPENDED', 'BLACKLISTED'].includes(status)) {
    where.status = status;
  }
  if (governorate) where.governorate = governorate;
  if (specialty) where.specialties = { has: specialty };
  if (minScore && !Number.isNaN(Number(minScore))) {
    where.score = { gte: Number(minScore) };
  }

  const subcontractors = await prisma.subcontractor.findMany({
    where,
    include: {
      _count: {
        select: { orders: true, documents: true },
      },
    },
    orderBy: [{ status: 'asc' }, { score: 'desc' }],
  });

  void user;
  return NextResponse.json(subcontractors);
}

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth(['ADMIN', 'PRODUCTION_MANAGER']);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = createSubcontractorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const count = await prisma.subcontractor.count();
  const code = data.code || `ST-${String(count + 1).padStart(3, '0')}`;

  try {
    const created = await prisma.subcontractor.create({
      data: {
        code,
        companyName: data.companyName,
        specialties: data.specialties,
        matriculeFiscal: data.matriculeFiscal || null,
        rne: data.rne || null,
        contactName: data.contactName,
        contactPhone: data.contactPhone,
        contactEmail: data.contactEmail || null,
        whatsappPhone: data.whatsappPhone || data.contactPhone,
        secondaryContact: data.secondaryContact || null,
        address: data.address || null,
        governorate: data.governorate,
        rib: data.rib || null,
        bankName: data.bankName || null,
        machinesCount: data.machinesCount,
        workersCount: data.workersCount,
        dailyCapacityPieces: data.dailyCapacityPieces,
        notes: data.notes || null,
        onboardingChecklist: {
          rneVerified: Boolean(data.rne),
          patenteVerified: false,
          cnssVerified: false,
          ribVerified: Boolean(data.rib),
          contractSigned: false,
          sampleApproved: false,
        },
      },
    });

    await createAuditLog({
      userId: user.id,
      action: 'CREATE_SUBCONTRACTOR',
      entityType: 'Subcontractor',
      entityId: created.id,
      details: { code: created.code, companyName: created.companyName },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur création sous-traitant';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
