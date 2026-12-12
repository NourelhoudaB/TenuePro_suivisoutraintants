import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { AppShell } from '@/components/layout/app-shell';

export const dynamic = 'force-dynamic';

export default async function BackofficeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }
  if (user.role === 'SUBCONTRACTOR') {
    redirect('/portal');
  }

  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 86400000);

  const [unreadNotifications, lateOrdersCount, expiringDocsCount] = await Promise.all([
    prisma.notification.count({
      where: { userId: user.id, isRead: false },
    }),
    prisma.subcontractOrder.count({
      where: {
        deadline: { lt: now },
        status: {
          notIn: ['DELIVERED', 'INVOICED', 'PAID', 'CANCELLED', 'REFUSED', 'DRAFT'],
        },
      },
    }),
    prisma.subcontractorDocument.count({
      where: {
        expiryDate: { lte: in30Days },
      },
    }),
  ]);

  const alertParts: string[] = [];
  if (lateOrdersCount > 0) {
    alertParts.push(`${lateOrdersCount} commande(s) en retard`);
  }
  if (expiringDocsCount > 0) {
    alertParts.push(`${expiringDocsCount} document(s) sous-traitant expirant sous 30 jours`);
  }

  return (
    <AppShell
      user={user}
      unreadNotifications={unreadNotifications}
      alertBannerText={alertParts.length > 0 ? `ALERTE : ${alertParts.join(' • ')}` : undefined}
    >
      {children}
    </AppShell>
  );
}
