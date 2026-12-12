import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const movementSchema = z.object({
  materialId: z.string().min(1),
  subcontractorId: z.string().optional().nullable(),
  orderId: z.string().optional().nullable(),
  type: z.enum(['SENT', 'RETURNED', 'CONSUMED', 'WASTE', 'ADJUSTMENT']),
  quantity: z.coerce.number().positive(),
  notes: z.string().optional().nullable(),
});

const confirmSchema = z.object({
  movementId: z.string().min(1),
});

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'STOREKEEPER',
  ]);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = movementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données mouvement invalides' }, { status: 400 });
  }

  const data = parsed.data;
  const stockDelta =
    data.type === 'SENT'
      ? -data.quantity
      : data.type === 'RETURNED' || data.type === 'ADJUSTMENT'
        ? data.quantity
        : 0;

  const [movement] = await prisma.$transaction([
    prisma.materialMovement.create({
      data: {
        materialId: data.materialId,
        subcontractorId: data.subcontractorId || null,
        orderId: data.orderId || null,
        type: data.type,
        quantity: data.quantity,
        notes: data.notes || null,
        createdById: user.id,
      },
    }),
    ...(stockDelta !== 0
      ? [
          prisma.material.update({
            where: { id: data.materialId },
            data: { currentStock: { increment: stockDelta } },
          }),
        ]
      : []),
  ]);

  await createAuditLog({
    userId: user.id,
    action: `MATERIAL_${data.type}`,
    entityType: 'MaterialMovement',
    entityId: movement.id,
    details: { materialId: data.materialId, quantity: data.quantity, orderId: data.orderId },
  });

  return NextResponse.json(movement, { status: 201 });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireApiAuth(['SUBCONTRACTOR', 'ADMIN', 'STOREKEEPER']);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = confirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'ID mouvement requis' }, { status: 400 });
  }

  const mv = await prisma.materialMovement.findUnique({
    where: { id: parsed.data.movementId },
  });
  if (!mv) {
    return NextResponse.json({ error: 'Mouvement introuvable' }, { status: 404 });
  }
  if (user.role === 'SUBCONTRACTOR' && mv.subcontractorId !== user.subcontractorId) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  const updated = await prisma.materialMovement.update({
    where: { id: mv.id },
    data: {
      confirmedBySubcontractor: true,
      confirmedAt: new Date(),
    },
  });

  return NextResponse.json(updated);
}
