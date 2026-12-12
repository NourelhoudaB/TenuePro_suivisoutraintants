import Link from 'next/link';
import { AlertTriangle, Factory, Calendar } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';
import { ORDER_STATUS_LABELS_FR, ORDER_STATUS_BADGE_VARIANT } from '@/lib/order-state-machine';

export const dynamic = 'force-dynamic';

export default async function ProductionPage() {
  const now = new Date();
  const activeOrders = await prisma.subcontractOrder.findMany({
    where: {
      status: {
        in: ['ACCEPTED', 'MATERIAL_DELIVERED', 'IN_PRODUCTION', 'READY_FOR_INSPECTION', 'INSPECTED'],
      },
    },
    include: {
      subcontractor: { select: { companyName: true, governorate: true } },
      productModel: { select: { name: true, code: true } },
      stages: true,
    },
    orderBy: { deadline: 'asc' },
  });

  // Build 14-day Gantt window starting 3 days ago
  const startDay = new Date(now.getTime() - 3 * 86400000);
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(startDay.getTime() + i * 86400000);
    return {
      key: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('fr-TN', { day: '2-digit', month: '2-digit' }),
      isToday: d.toDateString() === now.toDateString(),
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Factory className="h-6 w-6 text-brand-red" />
          Suivi de production
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Avancement par étape, planning Gantt sur 14 jours et détection automatique des retards
        </p>
      </div>

      {/* Gantt-style Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="h-4 w-4 text-brand-red" />
            Planning des échéances (14 jours)
          </CardTitle>
          <CardDescription>
            Les barres rouges signalent les commandes en retard ou à échéance critique
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="py-2 pe-3 text-start min-w-[200px]">Commande / Atelier</th>
                  {days.map((d) => (
                    <th
                      key={d.key}
                      className={`px-1.5 py-2 text-center font-medium ${
                        d.isToday ? 'bg-brand-red text-white rounded-t' : 'text-gray-500'
                      }`}
                    >
                      {d.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {activeOrders.map((o) => {
                  const late = o.deadline < now;
                  const deadlineStr = o.deadline.toISOString().slice(0, 10);
                  const createdStr = o.createdAt.toISOString().slice(0, 10);
                  return (
                    <tr key={o.id} className="hover:bg-gray-50">
                      <td className="py-2.5 pe-3">
                        <Link
                          href={`/orders/${o.id}`}
                          className="font-semibold text-gray-900 hover:text-brand-red"
                        >
                          {o.orderNumber}
                        </Link>
                        <p className="text-[11px] text-gray-500 truncate max-w-[190px]">
                          {o.subcontractor.companyName}
                        </p>
                      </td>
                      {days.map((d) => {
                        const inSpan = d.key >= createdStr && d.key <= deadlineStr;
                        const isDeadline = d.key === deadlineStr;
                        return (
                          <td key={d.key} className="px-0.5 py-2">
                            {inSpan ? (
                              <div
                                className={`h-4 rounded-sm ${
                                  late
                                    ? 'bg-red-500'
                                    : isDeadline
                                      ? 'bg-amber-500'
                                      : 'bg-gray-800/80'
                                }`}
                                title={`Échéance : ${formatDate(o.deadline)}`}
                              />
                            ) : (
                              <div className="h-4" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Per-Order Stage Progress Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {activeOrders.map((order) => {
          const late = order.deadline < now;
          const totalTarget = order.stages.reduce((s, st) => s + st.targetQuantity, 0);
          const totalDone = order.stages.reduce((s, st) => s + st.completedQuantity, 0);
          const overallPct = totalTarget > 0 ? Math.round((totalDone / totalTarget) * 100) : 0;

          return (
            <Link key={order.id} href={`/orders/${order.id}`}>
              <Card className={`h-full hover:border-brand-red/60 transition-colors ${late ? 'border-red-300' : ''}`}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-serif font-bold text-gray-950">
                        {order.orderNumber} — {order.productModel.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {order.subcontractor.companyName} ({order.subcontractor.governorate}) • {order.totalQuantity} pcs
                      </p>
                    </div>
                    <Badge variant={ORDER_STATUS_BADGE_VARIANT[order.status]}>
                      {ORDER_STATUS_LABELS_FR[order.status]}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className={late ? 'font-bold text-brand-red inline-flex items-center gap-1' : 'text-gray-600'}>
                      {late && <AlertTriangle className="h-3.5 w-3.5" />}
                      Échéance : {formatDate(order.deadline)}
                    </span>
                    <span className="font-semibold text-gray-900">Avancement global : {overallPct}%</span>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5 pt-1">
                    {order.stages.slice(0, 5).map((st) => {
                      const pct = st.targetQuantity > 0 ? Math.round((st.completedQuantity / st.targetQuantity) * 100) : 0;
                      return (
                        <div key={st.id} className="text-center">
                          <div className="h-1.5 w-full rounded-full bg-gray-200 overflow-hidden">
                            <div
                              className={`h-full ${pct >= 100 ? 'bg-emerald-600' : pct > 0 ? 'bg-amber-500' : 'bg-gray-300'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="mt-1 block text-[10px] text-gray-500 truncate">
                            {st.stage.slice(0, 6)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
