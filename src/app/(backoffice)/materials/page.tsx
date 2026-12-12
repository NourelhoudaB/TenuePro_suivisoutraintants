import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { MaterialsClient } from '@/components/materials/materials-client';

export const dynamic = 'force-dynamic';

export default async function MaterialsPage() {
  const user = await getSessionUser();
  const [materials, movements, subcontractors, orders] = await Promise.all([
    prisma.material.findMany({ orderBy: [{ category: 'asc' }, { name: 'asc' }] }),
    prisma.materialMovement.findMany({
      include: {
        material: { select: { code: true, name: true, unit: true } },
        subcontractor: { select: { companyName: true } },
        order: { select: { orderNumber: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.subcontractor.findMany({
      select: { id: true, companyName: true },
      orderBy: { companyName: 'asc' },
    }),
    prisma.subcontractOrder.findMany({
      include: {
        subcontractor: { select: { companyName: true } },
        productModel: {
          include: { bomItems: { include: { material: true } } },
        },
        materialMovements: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
    }),
  ]);

  // Compute BOM Reconciliation rows
  const reconciliation = [];
  for (const order of orders) {
    for (const bom of order.productModel.bomItems) {
      const theoretical =
        order.totalQuantity * bom.quantityPerPiece * (1 + bom.wastePercent / 100);
      const relatedMvs = order.materialMovements.filter(
        (m) => m.materialId === bom.materialId
      );
      const sent = relatedMvs.filter((m) => m.type === 'SENT').reduce((s, m) => s + m.quantity, 0);
      const returned = relatedMvs
        .filter((m) => m.type === 'RETURNED')
        .reduce((s, m) => s + m.quantity, 0);
      const consumed = relatedMvs
        .filter((m) => m.type === 'CONSUMED')
        .reduce((s, m) => s + m.quantity, 0);
      const waste = relatedMvs
        .filter((m) => m.type === 'WASTE')
        .reduce((s, m) => s + m.quantity, 0);

      if (sent > 0 || consumed > 0) {
        const netUsed = sent - returned;
        const variance = netUsed - theoretical;
        reconciliation.push({
          orderNumber: order.orderNumber,
          subcontractor: order.subcontractor.companyName,
          materialName: bom.material.name,
          unit: bom.material.unit,
          theoretical,
          sent,
          returned,
          consumed,
          waste,
          variance,
        });
      }
    }
  }

  const canEdit = ['ADMIN', 'PRODUCTION_MANAGER', 'STOREKEEPER'].includes(user?.role || '');

  return (
    <MaterialsClient
      materials={JSON.parse(JSON.stringify(materials))}
      movements={JSON.parse(JSON.stringify(movements))}
      reconciliation={reconciliation}
      subcontractors={subcontractors}
      orders={orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        subcontractorId: o.subcontractorId,
      }))}
      canEdit={canEdit}
    />
  );
}
