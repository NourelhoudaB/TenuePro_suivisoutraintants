import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';
import {
  canRoleTransitionOrder,
  isReworkTransition,
  ORDER_STATUS_LABELS_FR,
} from '@/lib/order-state-machine';
import { calculateSubcontractorScore } from '@/lib/scoring';
import type { OrderStatus } from '@prisma/client';

const transitionSchema = z.object({
  toStatus: z.enum([
    'DRAFT',
    'SENT',
    'ACCEPTED',
    'REFUSED',
    'MATERIAL_DELIVERED',
    'IN_PRODUCTION',
    'READY_FOR_INSPECTION',
    'INSPECTED',
    'DELIVERED',
    'INVOICED',
    'PAID',
    'CANCELLED',
  ]),
  reason: z.string().optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireApiAuth();
  if (error) return error;

  const order = await prisma.subcontractOrder.findUnique({
    where: { id: params.id },
    include: {
      subcontractor: true,
      productModel: { include: { bomItems: { include: { material: true } } } },
      clientOrder: true,
      stages: true,
      deliveries: { orderBy: { deliveredAt: 'desc' } },
      statusHistory: {
        include: { changedBy: { select: { name: true, role: true } } },
        orderBy: { createdAt: 'desc' },
      },
      materialMovements: {
        include: { material: true },
        orderBy: { createdAt: 'desc' },
      },
      inspections: {
        include: { inspector: { select: { name: true } } },
        orderBy: { inspectedAt: 'desc' },
      },
      comments: {
        where: user.role === 'SUBCONTRACTOR' ? { isInternal: false } : undefined,
        include: { author: { select: { name: true, role: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
  }

  if (user.role === 'SUBCONTRACTOR' && order.subcontractorId !== user.subcontractorId) {
    return NextResponse.json({ error: 'Accès interdit à cette commande' }, { status: 403 });
  }

  return NextResponse.json(order);
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireApiAuth();
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = transitionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Transition invalide' }, { status: 400 });
  }

  const order = await prisma.subcontractOrder.findUnique({
    where: { id: params.id },
  });
  if (!order) {
    return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
  }

  if (user.role === 'SUBCONTRACTOR' && order.subcontractorId !== user.subcontractorId) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  const fromStatus = order.status;
  const toStatus = parsed.data.toStatus as OrderStatus;

  if (!canRoleTransitionOrder(user.role, fromStatus, toStatus)) {
    return NextResponse.json(
      {
        error: `Transition non autorisée : ${ORDER_STATUS_LABELS_FR[fromStatus]} → ${ORDER_STATUS_LABELS_FR[toStatus]} pour le rôle ${user.role}`,
      },
      { status: 400 }
    );
  }

  const now = new Date();
  const rework = isReworkTransition(fromStatus, toStatus);

  const updated = await prisma.subcontractOrder.update({
    where: { id: order.id },
    data: {
      status: toStatus,
      sentAt: toStatus === 'SENT' ? now : order.sentAt,
      acceptedAt: toStatus === 'ACCEPTED' ? now : order.acceptedAt,
      completedAt: toStatus === 'DELIVERED' ? now : order.completedAt,
      reworkCount: rework ? order.reworkCount + 1 : order.reworkCount,
      statusHistory: {
        create: {
          fromStatus,
          toStatus,
          reason: parsed.data.reason || null,
          changedById: user.id,
        },
      },
    },
  });

  // Recalculate subcontractor score when an order is delivered or sent to rework
  if (toStatus === 'DELIVERED' || rework) {
    const [scOrders, scInspections] = await Promise.all([
      prisma.subcontractOrder.findMany({
        where: { subcontractorId: order.subcontractorId },
        select: { status: true, deadline: true, completedAt: true, reworkCount: true },
      }),
      prisma.qualityInspection.findMany({
        where: { subcontractorId: order.subcontractorId },
        select: {
          decision: true,
          sampleSize: true,
          criticalDefects: true,
          majorDefects: true,
          minorDefects: true,
        },
      }),
    ]);
    const scoreResult = calculateSubcontractorScore(scOrders, scInspections);
    await prisma.subcontractor.update({
      where: { id: order.subcontractorId },
      data: {
        score: scoreResult.overallScore,
        qualityScore: scoreResult.qualityScore,
        deliveryScore: scoreResult.deliveryScore,
      },
    });
  }

  await createAuditLog({
    userId: user.id,
    action: `ORDER_TRANSITION_${toStatus}`,
    entityType: 'SubcontractOrder',
    entityId: order.id,
    details: { orderNumber: order.orderNumber, fromStatus, toStatus, reason: parsed.data.reason },
  });

  return NextResponse.json(updated);
}
