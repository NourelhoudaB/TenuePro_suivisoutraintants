'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDateTime } from '@/lib/utils';

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationsClient({
  notifications,
}: {
  notifications: NotificationRow[];
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  const markAllRead = async () => {
    setBusy(true);
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true }),
      });
      toast.success('Toutes les alertes ont été marquées comme lues');
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const markOneRead = async (id: string) => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bell className="h-6 w-6 text-brand-red" />
            Centre de notifications &amp; alertes
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Retards de production, documents expirants, non-conformités qualité et échéances
          </p>
        </div>
        {notifications.some((n) => !n.isRead) && (
          <Button variant="outline" onClick={markAllRead} disabled={busy}>
            <CheckCheck className="h-4 w-4" /> Tout marquer comme lu
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="Aucune notification"
          description="Vous êtes à jour sur toutes les alertes Tenue Pro."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card
              key={n.id}
              className={n.isRead ? 'opacity-75' : 'border-brand-red/40 bg-brand-red-light/20'}
            >
              <CardContent className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        n.type === 'LATE_ORDER' || n.type === 'QUALITY_ISSUE'
                          ? 'danger'
                          : n.type === 'EXPIRING_DOC' || n.type === 'PAYMENT_DUE'
                            ? 'warning'
                            : 'info'
                      }
                    >
                      {n.type}
                    </Badge>
                    <span className="font-semibold text-sm text-gray-900">{n.title}</span>
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-brand-red" aria-label="Non lu" />
                    )}
                  </div>
                  <p className="mt-1 text-sm text-gray-600">{n.message}</p>
                  <p className="mt-1 text-xs text-gray-400">{formatDateTime(n.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {n.link && (
                    <Link href={n.link} onClick={() => !n.isRead && markOneRead(n.id)}>
                      <Button size="sm" variant="outline">
                        Ouvrir <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  )}
                  {!n.isRead && (
                    <Button size="sm" variant="ghost" onClick={() => markOneRead(n.id)}>
                      Lu
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
