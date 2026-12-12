import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { SubcontractorDetailClient } from '@/components/subcontractors/subcontractor-detail-client';

export const dynamic = 'force-dynamic';

export default async function SubcontractorDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getSessionUser();
  const sc = await prisma.subcontractor.findUnique({
    where: { id: params.id },
    include: {
      documents: { orderBy: { expiryDate: 'asc' } },
      orders: {
        include: { productModel: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 30,
      },
      inspections: {
        include: { order: { select: { orderNumber: true } } },
        orderBy: { inspectedAt: 'desc' },
        take: 20,
      },
      invoices: {
        orderBy: { issueDate: 'desc' },
        take: 20,
      },
    },
  });

  if (!sc) notFound();

  const serialized = JSON.parse(JSON.stringify(sc));
  const canEdit = user?.role === 'ADMIN' || user?.role === 'PRODUCTION_MANAGER';

  return <SubcontractorDetailClient subcontractor={serialized} canEdit={canEdit} />;
}
