import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';
import type { ProductionStage } from '@prisma/client';

const createOrderSchema = z.object({
  productModelId: z.string().min(1),
  subcontractorId: z.string().min(1),
  clientOrderId: z.string().optional().nullable(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL'),
  quantityMatrix: z.record(z.record(z.coerce.number().int().min(0))),
  unitPrice: z.coerce.number().positive(),
  deadline: z.string().min(1),
  techPackPath: z.string().optional().nullable(),
  instructions: z.string().optional().nullable(),
  expectedDeliveryCondition: z
    .enum(['PACKED_READY', 'NEEDS_PACKAGING', 'NEEDS_FINITION', 'SEMI_FINISHED'])
    .default('PACKED_READY'),
  orderNomenclature: z
    .array(
      z.object({
        component: z.string().min(1),
        category: z.string().default('Mercerie'),
        quantityPerPiece: z.coerce.number().positive(),
        unit: z.string().default('pièce'),
        suppliedBy: z.enum(['TENUE_PRO', 'SUBCONTRACTOR']).default('TENUE_PRO'),
        notes: z.string().optional(),
      })
    )
    .optional(),
  assignedOperations: z
    .array(
      z.object({
        step: z.coerce.number().int().positive(),
        name: z.string().min(1),
        assignedTo: z.enum(['SUBCONTRACTOR', 'TENUE_PRO']).default('SUBCONTRACTOR'),
        description: z.string().optional(),
      })
    )
    .optional(),
  deliveryConditions: z.string().optional().nullable(),
  nonComplianceConsequences: z.string().optional().nullable(),
  sendImmediately: z.boolean().optional(),
});

export async function GET(request: Request) {
  const { user, error } = await requireApiAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const subcontractorId = searchParams.get('subcontractorId');

  const where: Record<string, unknown> = {};
  if (user.role === 'SUBCONTRACTOR') {
    if (!user.subcontractorId) return NextResponse.json([]);
    where.subcontractorId = user.subcontractorId;
    where.status = { not: 'DRAFT' };
  } else {
    if (status) where.status = status;
    if (subcontractorId) where.subcontractorId = subcontractorId;
  }

  const orders = await prisma.subcontractOrder.findMany({
    where,
    include: {
      subcontractor: { select: { id: true, code: true, companyName: true, governorate: true } },
      productModel: { select: { id: true, code: true, name: true, category: true } },
      clientOrder: { select: { id: true, reference: true, clientName: true } },
      stages: true,
    },
    orderBy: [{ deadline: 'asc' }, { createdAt: 'desc' }],
  });

  return NextResponse.json(orders);
}

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth(['ADMIN', 'PRODUCTION_MANAGER']);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données commande invalides', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  let totalQuantity = 0;
  for (const colorMap of Object.values(data.quantityMatrix)) {
    for (const qty of Object.values(colorMap)) {
      totalQuantity += Number(qty || 0);
    }
  }
  if (totalQuantity <= 0) {
    return NextResponse.json(
      { error: 'La quantité totale doit être supérieure à 0' },
      { status: 400 }
    );
  }

  const model = await prisma.productModel.findUnique({ where: { id: data.productModelId } });
  if (!model) {
    return NextResponse.json({ error: 'Modèle produit introuvable' }, { status: 404 });
  }

  const sc = await prisma.subcontractor.findUnique({ where: { id: data.subcontractorId } });
  if (!sc) {
    return NextResponse.json({ error: 'Sous-traitant introuvable' }, { status: 404 });
  }
  if (sc.status === 'BLACKLISTED') {
    return NextResponse.json(
      { error: 'Impossible d’assigner une commande à un sous-traitant sur liste noire' },
      { status: 400 }
    );
  }

  const count = await prisma.subcontractOrder.count();
  const year = new Date().getFullYear();
  const orderNumber = `CMD-${year}-${String(count + 1).padStart(3, '0')}`;
  const initialStatus = data.sendImmediately ? 'SENT' : 'DRAFT';

  const stageList: ProductionStage[] = [
    'COUPE',
    'ASSEMBLAGE',
    ...(model.hasEmbroidery || model.hasPrinting ? (['BRODERIE_IMPRESSION'] as ProductionStage[]) : []),
    'FINITION',
    'REPASSAGE',
    'EMBALLAGE',
  ];

  const created = await prisma.subcontractOrder.create({
    data: {
      orderNumber,
      clientOrderId: data.clientOrderId || null,
      productModelId: data.productModelId,
      subcontractorId: data.subcontractorId,
      status: initialStatus,
      priority: data.priority,
      quantityMatrix: data.quantityMatrix,
      totalQuantity,
      unitPrice: data.unitPrice,
      totalAmount: Math.round(totalQuantity * data.unitPrice * 100) / 100,
      deadline: new Date(data.deadline),
      sentAt: data.sendImmediately ? new Date() : null,
      techPackPath: data.techPackPath || model.techPackPath || null,
      instructions: data.instructions || null,
      expectedDeliveryCondition: data.expectedDeliveryCondition,
      orderNomenclature:
        data.orderNomenclature && data.orderNomenclature.length > 0
          ? data.orderNomenclature
          : (model.defaultNomenclature ?? undefined),
      assignedOperations:
        data.assignedOperations && data.assignedOperations.length > 0
          ? data.assignedOperations
          : (model.defaultOperations ?? undefined),
      deliveryConditions: data.deliveryConditions || null,
      nonComplianceConsequences: data.nonComplianceConsequences || null,
      createdById: user.id,
      statusHistory: {
        create: {
          fromStatus: null,
          toStatus: initialStatus,
          reason: data.sendImmediately ? 'Création et envoi au sous-traitant' : 'Création brouillon',
          changedById: user.id,
        },
      },
      stages: {
        create: stageList.map((stage) => ({
          stage,
          targetQuantity: totalQuantity,
          completedQuantity: 0,
          status: 'PENDING',
        })),
      },
    },
    include: {
      subcontractor: true,
      productModel: true,
      stages: true,
    },
  });

  // Notify subcontractor users if sent immediately
  if (data.sendImmediately) {
    const scUsers = await prisma.user.findMany({
      where: { subcontractorId: sc.id, isActive: true },
      select: { id: true },
    });
    if (scUsers.length > 0) {
      await prisma.notification.createMany({
        data: scUsers.map((u) => ({
          userId: u.id,
          type: 'ORDER_UPDATE',
          title: `Nouvelle commande : ${orderNumber}`,
          message: `${model.name} (${totalQuantity} pcs) — Échéance ${new Date(data.deadline).toLocaleDateString('fr-TN')}`,
          link: `/portal/orders/${created.id}`,
        })),
      });
    }
  }

  await createAuditLog({
    userId: user.id,
    action: 'CREATE_ORDER',
    entityType: 'SubcontractOrder',
    entityId: created.id,
    details: { orderNumber, totalQuantity, subcontractor: sc.companyName },
  });

  return NextResponse.json(created, { status: 201 });
}
