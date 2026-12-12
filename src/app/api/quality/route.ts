import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';
import { calculateSubcontractorScore, getAqlSampleRecommendation } from '@/lib/scoring';

const inspectionSchema = z.object({
  orderId: z.string().min(1),
  aqlLevel: z.string().default('2.5'),
  criticalDefects: z.coerce.number().int().min(0).default(0),
  majorDefects: z.coerce.number().int().min(0).default(0),
  minorDefects: z.coerce.number().int().min(0).default(0),
  checklist: z.record(z.boolean()),
  defects: z
    .array(
      z.object({
        type: z.string(),
        severity: z.enum(['CRITICAL', 'MAJOR', 'MINOR']),
        count: z.coerce.number().int().min(1),
      })
    )
    .optional(),
  photoPaths: z.array(z.string()).optional(),
  decision: z.enum(['ACCEPTED', 'REWORK', 'REJECTED']),
  nonConformityReport: z.string().optional().nullable(),
  correctiveAction: z.string().optional().nullable(),
});

export async function GET() {
  const { error } = await requireApiAuth([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'QUALITY_CONTROLLER',
  ]);
  if (error) return error;

  const inspections = await prisma.qualityInspection.findMany({
    include: {
      order: { select: { orderNumber: true, totalQuantity: true } },
      subcontractor: { select: { companyName: true } },
      inspector: { select: { name: true } },
    },
    orderBy: { inspectedAt: 'desc' },
  });
  return NextResponse.json(inspections);
}

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'QUALITY_CONTROLLER',
  ]);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = inspectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données inspection invalides', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const order = await prisma.subcontractOrder.findUnique({
    where: { id: data.orderId },
  });
  if (!order) {
    return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
  }

  const aql = getAqlSampleRecommendation(order.totalQuantity);
  const count = await prisma.qualityInspection.count();
  const inspectionNumber = `QC-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

  const inspection = await prisma.qualityInspection.create({
    data: {
      inspectionNumber,
      orderId: order.id,
      subcontractorId: order.subcontractorId,
      inspectorId: user.id,
      lotSize: order.totalQuantity,
      sampleSize: aql.sampleSize,
      aqlLevel: data.aqlLevel,
      maxAllowedDefects: aql.maxAllowedMajor,
      criticalDefects: data.criticalDefects,
      majorDefects: data.majorDefects,
      minorDefects: data.minorDefects,
      checklist: data.checklist,
      defects: data.defects ?? [],
      photoPaths: data.photoPaths ?? [],
      decision: data.decision,
      nonConformityReport: data.nonConformityReport || null,
      correctiveAction: data.correctiveAction || null,
    },
  });

  // Update order status based on quality decision
  const nextOrderStatus = data.decision === 'ACCEPTED' ? 'INSPECTED' : 'IN_PRODUCTION';
  await prisma.subcontractOrder.update({
    where: { id: order.id },
    data: {
      status: nextOrderStatus,
      reworkCount: data.decision !== 'ACCEPTED' ? { increment: 1 } : undefined,
      statusHistory: {
        create: {
          fromStatus: order.status,
          toStatus: nextOrderStatus,
          reason: `Contrôle qualité ${inspectionNumber} : ${data.decision}`,
          changedById: user.id,
        },
      },
    },
  });

  // Recalculate subcontractor score automatically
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

  const scoreRes = calculateSubcontractorScore(scOrders, scInspections);
  await prisma.subcontractor.update({
    where: { id: order.subcontractorId },
    data: {
      score: scoreRes.overallScore,
      qualityScore: scoreRes.qualityScore,
      deliveryScore: scoreRes.deliveryScore,
    },
  });

  // Notify managers if REWORK or REJECTED
  if (data.decision !== 'ACCEPTED') {
    const managers = await prisma.user.findMany({
      where: { role: { in: ['ADMIN', 'PRODUCTION_MANAGER'] }, isActive: true },
      select: { id: true },
    });
    if (managers.length > 0) {
      await prisma.notification.createMany({
        data: managers.map((m) => ({
          userId: m.id,
          type: 'QUALITY_ISSUE',
          title: `Non-conformité ${inspectionNumber} (${data.decision})`,
          message: `Commande ${order.orderNumber} : ${data.criticalDefects} critiques, ${data.majorDefects} majeurs.`,
          link: `/quality`,
        })),
      });
    }
  }

  await createAuditLog({
    userId: user.id,
    action: `QUALITY_INSPECTION_${data.decision}`,
    entityType: 'QualityInspection',
    entityId: inspection.id,
    details: { inspectionNumber, orderNumber: order.orderNumber, newScore: scoreRes.overallScore },
  });

  return NextResponse.json(inspection, { status: 201 });
}
