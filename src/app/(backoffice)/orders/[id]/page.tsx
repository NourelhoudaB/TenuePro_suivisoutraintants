import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { OrderDetailClient } from '@/components/orders/order-detail-client';

export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getSessionUser();
  if (!user) notFound();

  const order = await prisma.subcontractOrder.findUnique({
    where: { id: params.id },
    include: {
      subcontractor: {
        select: { id: true, companyName: true, code: true, contactName: true, contactPhone: true },
      },
      productModel: { select: { code: true, name: true } },
      stages: true,
      deliveries: { orderBy: { deliveredAt: 'desc' } },
      statusHistory: {
        include: { changedBy: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      comments: {
        include: { author: { select: { name: true, role: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!order) notFound();

  return (
    <OrderDetailClient
      order={JSON.parse(JSON.stringify(order))}
      userRole={user.role}
    />
  );
}
