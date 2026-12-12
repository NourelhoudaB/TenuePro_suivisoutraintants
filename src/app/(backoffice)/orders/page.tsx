import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { OrdersClient } from '@/components/orders/orders-client';

export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  const user = await getSessionUser();
  const [orders, subcontractors, productModels] = await Promise.all([
    prisma.subcontractOrder.findMany({
      include: {
        subcontractor: { select: { id: true, companyName: true, code: true } },
        productModel: { select: { id: true, name: true, code: true } },
      },
      orderBy: [{ deadline: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.subcontractor.findMany({
      select: { id: true, companyName: true, status: true },
      orderBy: { companyName: 'asc' },
    }),
    prisma.productModel.findMany({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        defaultUnitPrice: true,
        sizes: true,
        colors: true,
        defaultNomenclature: true,
        defaultOperations: true,
      },
      orderBy: { name: 'asc' },
    }),
  ]);

  const canCreate = user?.role === 'ADMIN' || user?.role === 'PRODUCTION_MANAGER';

  return (
    <OrdersClient
      orders={JSON.parse(JSON.stringify(orders))}
      subcontractors={subcontractors}
      productModels={JSON.parse(JSON.stringify(productModels))}
      canCreate={canCreate}
    />
  );
}
