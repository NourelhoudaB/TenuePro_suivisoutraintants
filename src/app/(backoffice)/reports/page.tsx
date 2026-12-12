import { prisma } from '@/lib/prisma';
import { ReportsClient } from '@/components/reports/reports-client';

export const dynamic = 'force-dynamic';

export default async function ReportsPage() {
  const [subcontractors, models, clientOrders] = await Promise.all([
    prisma.subcontractor.findMany({
      include: { _count: { select: { orders: true, inspections: true } } },
      orderBy: { score: 'desc' },
    }),
    prisma.productModel.findMany({
      include: { orders: { select: { totalQuantity: true, totalAmount: true } } },
    }),
    prisma.clientOrder.findMany({
      include: { subcontractOrders: { select: { totalQuantity: true, totalAmount: true } } },
    }),
  ]);

  const scorecards = subcontractors.map((sc) => ({
    code: sc.code,
    companyName: sc.companyName,
    governorate: sc.governorate,
    ordersCount: sc._count.orders,
    inspectionsCount: sc._count.inspections,
    qualityScore: sc.qualityScore,
    deliveryScore: sc.deliveryScore,
    score: sc.score,
  }));

  const costByModel = models.map((m) => {
    const totalQty = m.orders.reduce((s, o) => s + o.totalQuantity, 0);
    const totalCost = m.orders.reduce((s, o) => s + o.totalAmount, 0);
    return {
      code: m.code,
      name: m.name,
      category: m.category,
      totalQty,
      totalCost,
      avgCostPerPiece: totalQty > 0 ? totalCost / totalQty : m.defaultUnitPrice,
    };
  });

  const costByClient = clientOrders.map((co) => ({
    reference: co.reference,
    clientName: co.clientName,
    ordersCount: co.subcontractOrders.length,
    totalQty: co.subcontractOrders.reduce((s, o) => s + o.totalQuantity, 0),
    totalSubcontractCost: co.subcontractOrders.reduce((s, o) => s + o.totalAmount, 0),
  }));

  return (
    <ReportsClient
      scorecards={scorecards}
      costByModel={costByModel}
      costByClient={costByClient}
    />
  );
}
