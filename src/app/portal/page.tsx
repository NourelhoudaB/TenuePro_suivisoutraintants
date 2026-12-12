import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ORDER_STATUS_LABELS_FR, ORDER_STATUS_BADGE_VARIANT } from '@/lib/order-state-machine';
import { ArrowRight, PackageCheck } from 'lucide-react';
import { PortalMaterialConfirmButton } from '@/components/portal/portal-material-confirm';

export const dynamic = 'force-dynamic';

export default async function PortalHomePage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');

  if (!user.subcontractorId) {
    return (
      <EmptyState
        title="Compte non lié à un atelier"
        description="Contactez l'administrateur Tenue Pro pour associer votre compte à votre atelier sous-traitant."
      />
    );
  }

  const [subcontractor, orders, invoices, pendingMaterials] = await Promise.all([
    prisma.subcontractor.findUnique({
      where: { id: user.subcontractorId },
      select: { companyName: true, code: true, score: true },
    }),
    prisma.subcontractOrder.findMany({
      where: {
        subcontractorId: user.subcontractorId,
        status: { not: 'DRAFT' },
      },
      include: { productModel: { select: { name: true, code: true } } },
      orderBy: [{ deadline: 'asc' }],
    }),
    prisma.invoice.findMany({
      where: { subcontractorId: user.subcontractorId },
      orderBy: { issueDate: 'desc' },
    }),
    prisma.materialMovement.findMany({
      where: {
        subcontractorId: user.subcontractorId,
        type: 'SENT',
        confirmedBySubcontractor: false,
      },
      include: {
        material: { select: { name: true, unit: true } },
        order: { select: { orderNumber: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold">{subcontractor?.companyName}</h1>
            <p className="text-xs text-gray-500">
              Code {subcontractor?.code} • Score qualité &amp; délais :{' '}
              <strong className="text-brand-red">{subcontractor?.score.toFixed(1)}/100</strong>
            </p>
          </div>
          <Badge variant="default">{orders.length} commande(s)</Badge>
        </div>
      </div>

      {/* Material Receipts Pending Confirmation */}
      {pendingMaterials.length > 0 && (
        <Card className="border-amber-300 bg-amber-50/40">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-amber-700" />
              Matières à confirmer en réception ({pendingMaterials.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {pendingMaterials.map((mv) => (
              <div
                key={mv.id}
                className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-md border border-amber-200 bg-white p-3"
              >
                <div className="text-sm">
                  <p className="font-semibold">
                    {mv.material.name} — {mv.quantity} {mv.material.unit}
                  </p>
                  <p className="text-xs text-gray-500">
                    Commande {mv.order?.orderNumber || 'Général'} • Envoyé le {formatDate(mv.createdAt)}
                  </p>
                </div>
                <PortalMaterialConfirmButton movementId={mv.id} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Assigned Orders List */}
      <div className="space-y-3">
        <h2 className="font-serif text-lg font-semibold">Mes commandes</h2>
        {orders.length === 0 ? (
          <EmptyState
            title="Aucune commande assignée"
            description="Les nouvelles commandes envoyées par Tenue Pro apparaîtront ici."
          />
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <Link key={order.id} href={`/portal/orders/${order.id}`} className="block">
                <Card className="hover:border-brand-red transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-serif font-bold text-gray-900">
                          {order.orderNumber}
                        </p>
                        <p className="text-sm font-medium text-gray-700">
                          {order.productModel.name}
                        </p>
                      </div>
                      <Badge variant={ORDER_STATUS_BADGE_VARIANT[order.status]}>
                        {ORDER_STATUS_LABELS_FR[order.status]}
                      </Badge>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-gray-600">
                      <span>
                        <strong>{order.totalQuantity}</strong> pcs •{' '}
                        <strong>{formatCurrency(order.totalAmount)}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-brand-red">
                        Échéance {formatDate(order.deadline)} <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Invoices */}
      <div id="invoices" className="space-y-3 pt-2">
        <h2 className="font-serif text-lg font-semibold">Mes factures &amp; paiements</h2>
        {invoices.length === 0 ? (
          <EmptyState title="Aucune facture" />
        ) : (
          <div className="space-y-2.5">
            {invoices.map((inv) => (
              <Card key={inv.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{inv.invoiceNumber}</p>
                    <p className="text-xs text-gray-500">
                      Échéance : {formatDate(inv.dueDate)}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="text-sm font-bold">
                      {formatCurrency(inv.paidAmount)} / {formatCurrency(inv.totalAmount)}
                    </p>
                    <Badge variant={inv.status === 'PAID' ? 'success' : 'warning'}>
                      {inv.status}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
