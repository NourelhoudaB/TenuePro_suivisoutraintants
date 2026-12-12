import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const createMaterialSchema = z.object({
  code: z.string().min(2),
  name: z.string().min(2),
  category: z.enum(['FABRIC', 'ZIPPER', 'BUTTON', 'LABEL', 'THREAD', 'INTERLINING', 'PACKAGING', 'OTHER']),
  unit: z.enum(['METER', 'PIECE', 'SPOOL', 'KG', 'ROLL']).default('METER'),
  color: z.string().optional().nullable(),
  currentStock: z.coerce.number().min(0).default(0),
  minStock: z.coerce.number().min(0).default(10),
  unitCost: z.coerce.number().min(0).default(0),
  supplier: z.string().optional().nullable(),
});

export async function GET() {
  const { error } = await requireApiAuth([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'STOREKEEPER',
    'ACCOUNTANT',
  ]);
  if (error) return error;

  const materials = await prisma.material.findMany({
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
  });
  return NextResponse.json(materials);
}

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'STOREKEEPER',
  ]);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = createMaterialSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données matière invalides' }, { status: 400 });
  }

  try {
    const created = await prisma.material.create({ data: parsed.data });
    await createAuditLog({
      userId: user.id,
      action: 'CREATE_MATERIAL',
      entityType: 'Material',
      entityId: created.id,
      details: { code: created.code, name: created.name },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erreur création matière';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
