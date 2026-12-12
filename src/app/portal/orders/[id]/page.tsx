import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { OrderDetailClient } from '@/components/orders/order-detail-client';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function PortalOrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getSessionUser();
  if (!user) redirect('/login');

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
        where: { isInternal: false },
        include: { author: { select: { name: true, role: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!order) notFound();
  if (user.role === 'SUBCONTRACTOR' && order.subcontractorId !== user.subcontractorId) {
    redirect('/portal');
  }

  return (
    <div className="space-y-4">
      <Link
        href="/portal"
        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-red hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Retour au portail
      </Link>
      <OrderDetailClient
        order={JSON.parse(JSON.stringify(order))}
        userRole={user.role}
      />
    </div>
  );
}
