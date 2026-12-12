import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth } from '@/lib/permissions';

const stageUpdateSchema = z.object({
  stage: z.enum([
    'COUPE',
    'ASSEMBLAGE',
    'BRODERIE_IMPRESSION',
    'FINITION',
    'REPASSAGE',
    'EMBALLAGE',
  ]),
  completedQuantity: z.coerce.number().int().min(0),
  notes: z.string().optional().nullable(),
  photoPath: z.string().optional().nullable(),
});

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireApiAuth([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'QUALITY_CONTROLLER',
    'SUBCONTRACTOR',
  ]);
  if (error) return error;

  const order = await prisma.subcontractOrder.findUnique({
    where: { id: params.id },
  });
  if (!order) {
    return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
  }
  if (user.role === 'SUBCONTRACTOR' && order.subcontractorId !== user.subcontractorId) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = stageUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données étape invalides' }, { status: 400 });
  }

  const { stage, completedQuantity, notes, photoPath } = parsed.data;
  const existing = await prisma.orderStageProgress.findUnique({
    where: { orderId_stage: { orderId: order.id, stage } },
  });

  const target = existing?.targetQuantity ?? order.totalQuantity;
  const clamped = Math.min(completedQuantity, target);
  const status =
    clamped === 0 ? 'PENDING' : clamped >= target ? 'COMPLETED' : 'IN_PROGRESS';

  const photoPaths = existing?.photoPaths ?? [];
  if (photoPath && !photoPaths.includes(photoPath)) {
    photoPaths.push(photoPath);
  }

  const updated = await prisma.orderStageProgress.upsert({
    where: { orderId_stage: { orderId: order.id, stage } },
    update: {
      completedQuantity: clamped,
      status,
      startedAt: existing?.startedAt ?? (clamped > 0 ? new Date() : null),
      completedAt: status === 'COMPLETED' ? new Date() : null,
      notes: notes ?? existing?.notes,
      photoPaths,
      updatedById: user.id,
    },
    create: {
      orderId: order.id,
      stage,
      targetQuantity: target,
      completedQuantity: clamped,
      status,
      startedAt: clamped > 0 ? new Date() : null,
      completedAt: status === 'COMPLETED' ? new Date() : null,
      notes: notes ?? null,
      photoPaths,
      updatedById: user.id,
    },
  });

  return NextResponse.json(updated);
}
