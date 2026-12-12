import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { SubcontractorsClient } from '@/components/subcontractors/subcontractors-client';

export const dynamic = 'force-dynamic';

export default async function SubcontractorsPage() {
  const user = await getSessionUser();
  const subcontractors = await prisma.subcontractor.findMany({
    include: {
      _count: {
        select: { orders: true, documents: true },
      },
    },
    orderBy: [{ status: 'asc' }, { score: 'desc' }],
  });

  const canEdit = user?.role === 'ADMIN' || user?.role === 'PRODUCTION_MANAGER';

  return <SubcontractorsClient initialData={subcontractors} canEdit={canEdit} />;
}
