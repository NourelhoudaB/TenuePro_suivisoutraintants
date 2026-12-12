import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { AdminClient } from '@/components/admin/admin-client';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/dashboard');
  }

  const [users, models, auditLogs, subcontractors, settingRow] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        subcontractor: { select: { companyName: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.productModel.findMany({ orderBy: { code: 'asc' } }),
    prisma.auditLog.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.subcontractor.findMany({
      select: { id: true, companyName: true },
      orderBy: { companyName: 'asc' },
    }),
    prisma.appSetting.findUnique({ where: { key: 'company' } }),
  ]);

  const defaultSettings = {
    name: 'Tenue Pro',
    announcementBar: 'Impression Logo disponible • Suivi Sous-traitants Tenue Pro',
    email: 'contact@tenuepro.tn',
    phone: '+216 71 000 000',
    whatsapp: '21671000000',
    address: 'Tunis, Tunisie',
    matriculeFiscal: '1234567/A/M/000',
    defaultLocale: 'fr' as const,
  };

  const companySettings = settingRow?.value
    ? { ...defaultSettings, ...(settingRow.value as Record<string, unknown>) }
    : defaultSettings;

  return (
    <AdminClient
      users={JSON.parse(JSON.stringify(users))}
      models={JSON.parse(JSON.stringify(models))}
      auditLogs={JSON.parse(JSON.stringify(auditLogs))}
      subcontractors={subcontractors}
      companySettings={companySettings as typeof defaultSettings}
    />
  );
}
