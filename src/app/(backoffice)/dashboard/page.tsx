import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DashboardCharts } from '@/components/dashboard/dashboard-charts';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ORDER_STATUS_LABELS_FR, ORDER_STATUS_BADGE_VARIANT } from '@/lib/order-state-machine';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const t = await getTranslations('dashboard');
  const tNav = await getTranslations('nav');
  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 86400000);
  const in30Days = new Date(now.getTime() + 30 * 86400000);

  const activeStatuses = [
    'SENT',
    'ACCEPTED',
    'MATERIAL_DELIVERED',
    'IN_PRODUCTION',
    'READY_FOR_INSPECTION',
    'INSPECTED',
  ] as const;

  const [
    ordersInProgress,
    lateOrders,
    dueThisWeekCount,
    openQualityIssues,
    pendingInvoices,
    subcontractors,
    recentInspections,
    expiringDocs,
  ] = await Promise.all([
    prisma.subcontractOrder.count({
      where: { status: { in: [...activeStatuses] } },
    }),
    prisma.subcontractOrder.findMany({
      where: {
        deadline: { lt: now },
        status: { in: [...activeStatuses] },
      },
      include: { subcontractor: true, productModel: true },
      orderBy: { deadline: 'asc' },
      take: 6,
    }),
    prisma.subcontractOrder.count({
      where: {
        deadline: { gte: now, lte: in7Days },
        status: { in: [...activeStatuses] },
      },
    }),
    prisma.qualityInspection.count({
      where: { decision: { in: ['REWORK', 'REJECTED'] } },
    }),
    prisma.invoice.findMany({
      where: { status: { in: ['PENDING', 'PARTIALLY_PAID', 'DISPUTED'] } },
      select: { totalAmount: true, paidAmount: true },
    }),
    prisma.subcontractor.findMany({
      where: { status: 'ACTIVE' },
      include: {
        orders: {
          where: { status: { in: [...activeStatuses] } },
          select: { totalQuantity: true },
        },
      },
      orderBy: { score: 'desc' },
      take: 8,
    }),
    prisma.qualityInspection.findMany({
      orderBy: { inspectedAt: 'asc' },
      take: 10,
      select: {
        inspectionNumber: true,
        sampleSize: true,
        criticalDefects: true,
        majorDefects: true,
        minorDefects: true,
      },
    }),
    prisma.subcontractorDocument.findMany({
      where: { expiryDate: { lte: in30Days } },
      include: { subcontractor: true },
      orderBy: { expiryDate: 'asc' },
      take: 5,
    }),
  ]);

  const pendingPaymentsTotal = pendingInvoices.reduce(
    (acc: number, inv) =>
      acc + Math.max(0, Number(inv.totalAmount) - Number(inv.paidAmount)),
    0
  );

  const onTimeData = subcontractors.map((sc) => ({
    name: sc.companyName.split(' ').slice(0, 2).join(' '),
    deliveryScore: Math.round(sc.deliveryScore),
    qualityScore: Math.round(sc.qualityScore),
  }));

  const defectTrendData = recentInspections.map((insp) => {
    const totalDef = insp.criticalDefects + insp.majorDefects + insp.minorDefects;
    const rate = insp.sampleSize > 0 ? Math.round((totalDef / insp.sampleSize) * 1000) / 10 : 0;
    return { label: insp.inspectionNumber, defectRate: rate };
  });

  const loadVsCapacityData = subcontractors.map((sc) => ({
    name: sc.companyName.split(' ').slice(0, 2).join(' '),
    load: sc.orders.reduce((s, o) => s + o.totalQuantity, 0),
    weeklyCapacity: sc.dailyCapacityPieces * 6,
  }));

  const kpis = [
    {
      label: t('ordersInProgress'),
      value: String(ordersInProgress),
      icon: ClipboardList,
      tone: 'text-gray-900',
      href: '/orders',
    },
    {
      label: t('lateOrders'),
      value: String(lateOrders.length),
      icon: AlertTriangle,
      tone: lateOrders.length > 0 ? 'text-brand-red' : 'text-emerald-700',
      href: '/production',
    },
    {
      label: t('dueThisWeek'),
      value: String(dueThisWeekCount),
      icon: CalendarClock,
      tone: 'text-amber-700',
      href: '/production',
    },
    {
      label: t('openQualityIssues'),
      value: String(openQualityIssues),
      icon: ShieldAlert,
      tone: openQualityIssues > 0 ? 'text-brand-red' : 'text-emerald-700',
      href: '/quality',
    },
    {
      label: t('pendingPayments'),
      value: formatCurrency(pendingPaymentsTotal),
      icon: CreditCard,
      tone: 'text-gray-900',
      href: '/finances',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/orders">
            <Button>{t('newOrder')}</Button>
          </Link>
          <Link href="/subcontractors">
            <Button variant="outline">{tNav('subcontractors')}</Button>
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} href={kpi.href}>
              <Card className="hover:border-brand-red/40 transition-colors h-full">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-500">{kpi.label}</span>
                    <Icon className={`h-4 w-4 ${kpi.tone}`} />
                  </div>
                  <p className={`mt-2 text-2xl font-bold ${kpi.tone}`}>{kpi.value}</p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Alerts List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Commandes en retard</CardTitle>
              <CardDescription>Suivi immédiat requis auprès des ateliers</CardDescription>
            </div>
            <Link href="/orders" className="text-xs font-semibold text-brand-red hover:underline inline-flex items-center gap-1">
              Tout voir <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {lateOrders.length === 0 ? (
              <div className="flex items-center gap-2 rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                Aucune commande en retard actuellement.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {lateOrders.map((order) => (
                  <Link
                    key={order.id}
                    href={`/orders/${order.id}`}
                    className="flex items-center justify-between py-3 hover:bg-gray-50 -mx-2 px-2 rounded"
                  >
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {order.orderNumber} — {order.subcontractor.companyName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {order.productModel.name} • {order.totalQuantity} pcs
                      </p>
                    </div>
                    <div className="text-end">
                      <Badge variant={ORDER_STATUS_BADGE_VARIANT[order.status]}>
                        {ORDER_STATUS_LABELS_FR[order.status]}
                      </Badge>
                      <p className="mt-1 text-xs font-semibold text-brand-red">
                        Échéance: {formatDate(order.deadline)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Documents expirants (≤ 30 jours)</CardTitle>
              <CardDescription>RNE, Patente, CNSS et assurances ateliers</CardDescription>
            </div>
            <Link href="/subcontractors" className="text-xs font-semibold text-brand-red hover:underline inline-flex items-center gap-1">
              Sous-traitants <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {expiringDocs.length === 0 ? (
              <div className="flex items-center gap-2 rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                Tous les documents administratifs sont à jour.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {expiringDocs.map((doc) => {
                  const expired = doc.expiryDate && doc.expiryDate < now;
                  return (
                    <Link
                      key={doc.id}
                      href={`/subcontractors/${doc.subcontractorId}`}
                      className="flex items-center justify-between py-3 hover:bg-gray-50 -mx-2 px-2 rounded"
                    >
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{doc.title}</p>
                        <p className="text-xs text-gray-500">
                          {doc.subcontractor.companyName} ({doc.type})
                        </p>
                      </div>
                      <Badge variant={expired ? 'danger' : 'warning'}>
                        {expired ? 'Expiré' : formatDate(doc.expiryDate)}
                      </Badge>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Analytics Charts */}
      <DashboardCharts
        onTimeData={onTimeData}
        defectTrendData={defectTrendData}
        loadVsCapacityData={loadVsCapacityData}
      />
    </div>
  );
}
