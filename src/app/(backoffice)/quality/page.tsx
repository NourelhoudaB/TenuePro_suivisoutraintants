import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { QualityClient } from '@/components/quality/quality-client';

export const dynamic = 'force-dynamic';

export default async function QualityPage() {
  const user = await getSessionUser();
  const [inspections, orders] = await Promise.all([
    prisma.qualityInspection.findMany({
      include: {
        order: { select: { orderNumber: true } },
        subcontractor: { select: { companyName: true } },
        inspector: { select: { name: true } },
      },
      orderBy: { inspectedAt: 'desc' },
    }),
    prisma.subcontractOrder.findMany({
      where: { status: { notIn: ['DRAFT', 'CANCELLED', 'REFUSED', 'PAID'] } },
      select: {
        id: true,
        orderNumber: true,
        totalQuantity: true,
        subcontractor: { select: { companyName: true } },
      },
      orderBy: { deadline: 'asc' },
    }),
  ]);

  const canCreate = ['ADMIN', 'PRODUCTION_MANAGER', 'QUALITY_CONTROLLER'].includes(user?.role || '');

  return (
    <QualityClient
      inspections={JSON.parse(JSON.stringify(inspections))}
      orders={orders}
      canCreate={canCreate}
    />
  );
}
