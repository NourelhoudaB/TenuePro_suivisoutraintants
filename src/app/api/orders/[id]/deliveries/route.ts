import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const deliverySchema = z.object({
  quantity: z.coerce.number().int().positive(),
  receivedCondition: z
    .enum([
      'PACKED_READY',
      'NEEDS_PACKAGING',
      'NEEDS_FINITION',
      'SEMI_FINISHED',
      'INCOMPLETE_MISSING_PARTS',
    ])
    .default('PACKED_READY'),
  isConditionCompliant: z.boolean().default(true),
  missingDetails: z
    .array(
      z.object({
        item: z.string().min(1),
        missingQty: z.coerce.number().int().min(0).default(0),
        notes: z.string().optional(),
      })
    )
    .optional(),
  consequenceApplied: z.string().optional().nullable(),
  deductionAmount: z.coerce.number().min(0).default(0),
  notes: z.string().optional().nullable(),
});

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireApiAuth([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'STOREKEEPER',
  ]);
  if (error) return error;

  const order = await prisma.subcontractOrder.findUnique({
    where: { id: params.id },
  });
  if (!order) {
    return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = deliverySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données de livraison invalides' }, { status: 400 });
  }

  const d = parsed.data;
  const newDelivered = order.deliveredQuantity + d.quantity;
  const isPartial = newDelivered < order.totalQuantity;
  const count = await prisma.deliveryRecord.count();
  const deliveryNumber = `BL-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

  const missingSummary =
    d.missingDetails && d.missingDetails.length > 0
      ? d.missingDetails.map((m) => `${m.item} (${m.missingQty})`).join(', ')
      : '';

  const [record] = await prisma.$transaction([
    prisma.deliveryRecord.create({
      data: {
        orderId: order.id,
        deliveryNumber,
        quantity: d.quantity,
        isPartial,
        receivedCondition: d.receivedCondition,
        isConditionCompliant: d.isConditionCompliant,
        missingDetails: d.missingDetails ?? [],
        consequenceApplied: d.consequenceApplied || 'NONE',
        deductionAmount: d.deductionAmount,
        notes: d.notes || null,
      },
    }),
    prisma.subcontractOrder.update({
      where: { id: order.id },
      data: {
        deliveredQuantity: newDelivered,
        status: !isPartial && d.isConditionCompliant ? 'DELIVERED' : order.status,
        completedAt: !isPartial && d.isConditionCompliant ? new Date() : order.completedAt,
      },
    }),
    ...(d.deductionAmount > 0
      ? [
          prisma.deduction.create({
            data: {
              orderId: order.id,
              subcontractorId: order.subcontractorId,
              reason:
                d.consequenceApplied === 'MISSING_PARTS_CHARGEBACK'
                  ? 'LOST_MATERIAL'
                  : 'DEFECTS',
              amount: d.deductionAmount,
              description: `Livraison ${deliveryNumber} (${d.receivedCondition}) : ${
                missingSummary || d.notes || 'Finition/emballage repris en interne'
              }`,
              createdById: user.id,
            },
          }),
        ]
      : []),
  ]);

  await createAuditLog({
    userId: user.id,
    action: isPartial ? 'PARTIAL_DELIVERY' : 'FULL_DELIVERY',
    entityType: 'SubcontractOrder',
    entityId: order.id,
    details: {
      deliveryNumber,
      quantity: d.quantity,
      receivedCondition: d.receivedCondition,
      isConditionCompliant: d.isConditionCompliant,
      deductionAmount: d.deductionAmount,
    },
  });

  return NextResponse.json(record, { status: 201 });
}
