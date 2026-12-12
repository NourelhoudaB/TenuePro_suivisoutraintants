import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { NotificationsClient } from '@/components/notifications/notifications-client';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 60,
  });

  return <NotificationsClient notifications={JSON.parse(JSON.stringify(notifications))} />;
}
