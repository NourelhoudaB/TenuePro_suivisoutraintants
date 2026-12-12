import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { PortalShell } from '@/components/portal/portal-shell';

export const dynamic = 'force-dynamic';

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect('/login');

  // Internal staff visiting /portal are still allowed, or subcontractors see their own atelier
  let companyName = 'Tenue Pro Atelier';
  if (user.subcontractorId) {
    const sc = await prisma.subcontractor.findUnique({
      where: { id: user.subcontractorId },
      select: { companyName: true },
    });
    if (sc) companyName = sc.companyName;
  }

  return (
    <PortalShell userName={user.name} companyName={companyName}>
      {children}
    </PortalShell>
  );
}
