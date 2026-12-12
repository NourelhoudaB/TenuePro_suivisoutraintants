'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Camera,
  FileText,
  MessageSquare,
  Send,
  Truck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Package,
  ListChecks,
} from 'lucide-react';
import type { DeliveryCondition, OrderStatus, UserRole } from '@prisma/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/modal';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import {
  getAllowedNextStatuses,
  ORDER_STATUS_LABELS_FR,
  ORDER_STATUS_BADGE_VARIANT,
} from '@/lib/order-state-machine';
import {
  CONSEQUENCE_LABELS_FR,
  DELIVERY_CONDITION_BADGE,
  DELIVERY_CONDITION_LABELS_FR,
  type MissingDeliveryItem,
  type NomenclatureItem,
  type PieceOperationItem,
} from '@/lib/nomenclature';
import { compressImageFile } from '@/lib/image-compress';

interface OrderDetailData {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  priority: string;
  quantityMatrix: Record<string, Record<string, number>>;
  totalQuantity: number;
  deliveredQuantity: number;
  unitPrice: number;
  totalAmount: number;
  deadline: string;
  instructions: string | null;
  techPackPath: string | null;
  expectedDeliveryCondition: DeliveryCondition;
  orderNomenclature: NomenclatureItem[] | null;
  assignedOperations: PieceOperationItem[] | null;
  deliveryConditions: string | null;
  nonComplianceConsequences: string | null;
  reworkCount: number;
  subcontractor: {
    id: string;
    companyName: string;
    code: string;
    contactName: string;
    contactPhone: string;
  };
  productModel: {
    code: string;
    name: string;
  };
  stages: {
    id: string;
    stage: string;
    targetQuantity: number;
    completedQuantity: number;
    status: string;
    photoPaths: string[];
    notes: string | null;
  }[];
  deliveries: {
    id: string;
    deliveryNumber: string;
    quantity: number;
    isPartial: boolean;
    receivedCondition: DeliveryCondition;
    isConditionCompliant: boolean;
    missingDetails: MissingDeliveryItem[] | null;
    consequenceApplied: string | null;
    deductionAmount: number;
    notes: string | null;
    deliveredAt: string;
  }[];
  statusHistory: {
    id: string;
    fromStatus: OrderStatus | null;
    toStatus: OrderStatus;
    reason: string | null;
    createdAt: string;
    changedBy: { name: string };
  }[];
  comments: {
    id: string;
    content: string;
    isInternal: boolean;
    createdAt: string;
    author: { name: string; role: string };
  }[];
}

const STAGE_LABELS: Record<string, string> = {
  COUPE: 'Coupe',
  ASSEMBLAGE: 'Assemblage',
  BRODERIE_IMPRESSION: 'Broderie / Impression',
  FINITION: 'Finition',
  REPASSAGE: 'Repassage',
  EMBALLAGE: 'Emballage',
};

export function OrderDetailClient({
  order,
  userRole,
}: {
  order: OrderDetailData;
  userRole: UserRole;
}) {
  const router = useRouter();
  const [transitionTarget, setTransitionTarget] = React.useState<OrderStatus | null>(null);
  const [transitionReason, setTransitionReason] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  const [deliveryQty, setDeliveryQty] = React.useState(
    Math.max(0, order.totalQuantity - order.deliveredQuantity)
  );
  const [receivedCondition, setReceivedCondition] = React.useState<DeliveryCondition>(
    order.expectedDeliveryCondition || 'PACKED_READY'
  );
  const [isConditionCompliant, setIsConditionCompliant] = React.useState(true);
  const [missingDetails, setMissingDetails] = React.useState<MissingDeliveryItem[]>([]);
  const [consequenceApplied, setConsequenceApplied] = React.useState('NONE');
  const [deductionAmount, setDeductionAmount] = React.useState(0);
  const [deliveryNotes, setDeliveryNotes] = React.useState('');

  const [commentText, setCommentText] = React.useState('');
  const [isInternalComment, setIsInternalComment] = React.useState(false);

  const nextStatuses = getAllowedNextStatuses(userRole, order.status);
  const canRecordDelivery = ['ADMIN', 'PRODUCTION_MANAGER', 'STOREKEEPER'].includes(userRole);

  const handleTransition = async () => {
    if (!transitionTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toStatus: transitionTarget, reason: transitionReason }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Transition refusée');
        return;
      }
      toast.success(`Statut mis à jour : ${ORDER_STATUS_LABELS_FR[transitionTarget]}`);
      setTransitionTarget(null);
      setTransitionReason('');
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleStageUpdate = async (stage: string, qty: number, photoFile?: File | null) => {
    setBusy(true);
    try {
      let photoPath: string | null = null;
      if (photoFile) {
        const compressed = await compressImageFile(photoFile);
        const fd = new FormData();
        fd.append('file', compressed);
        fd.append('bucket', 'production-photos');
        fd.append('prefix', order.orderNumber.toLowerCase());
        const upRes = await fetch('/api/files/upload', { method: 'POST', body: fd });
        const upJson = await upRes.json();
        if (upRes.ok) photoPath = upJson.path;
        else toast.error(upJson.error || 'Erreur upload photo');
      }

      const res = await fetch(`/api/orders/${order.id}/stages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage, completedQuantity: qty, photoPath }),
      });
      if (!res.ok) throw new Error();
      toast.success(`Étape ${STAGE_LABELS[stage] || stage} mise à jour`);
      router.refresh();
    } catch {
      toast.error('Impossible de mettre à jour l’étape');
    } finally {
      setBusy(false);
    }
  };

  const handleDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deliveryQty <= 0) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/deliveries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantity: deliveryQty,
          receivedCondition,
          isConditionCompliant,
          missingDetails: missingDetails.filter((m) => m.item.trim() !== ''),
          consequenceApplied,
          deductionAmount,
          notes: deliveryNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erreur livraison');
        return;
      }
      toast.success(
        `Livraison ${json.deliveryNumber} enregistrée (${deliveryQty} pcs)${
          deductionAmount > 0 ? ` — Déduction ${deductionAmount} TND créée` : ''
        }`
      );
      setDeliveryNotes('');
      setMissingDetails([]);
      setDeductionAmount(0);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: commentText, isInternal: isInternalComment }),
      });
      if (!res.ok) throw new Error();
      setCommentText('');
      toast.success('Message publié');
      router.refresh();
    } catch {
      toast.error('Erreur publication message');
    } finally {
      setBusy(false);
    }
  };

  const openTechPack = async () => {
    if (!order.techPackPath) return;
    const res = await fetch(
      `/api/files/signed-url?bucket=tech-packs&path=${encodeURIComponent(order.techPackPath)}`
    );
    const json = await res.json();
    if (res.ok && json.signedUrl) {
      window.open(json.signedUrl, '_blank', 'noopener,noreferrer');
    } else {
      toast.error(json.error || 'Dossier technique non disponible');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-brand-red mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Retour aux commandes
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{order.orderNumber}</h1>
            <Badge variant={ORDER_STATUS_BADGE_VARIANT[order.status]}>
              {ORDER_STATUS_LABELS_FR[order.status]}
            </Badge>
            {order.reworkCount > 0 && (
              <Badge variant="danger">Reprises : {order.reworkCount}</Badge>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {order.productModel.name} ({order.productModel.code}) •{' '}
            <Link
              href={`/subcontractors/${order.subcontractor.id}`}
              className="font-semibold text-gray-800 hover:text-brand-red"
            >
              {order.subcontractor.companyName}
            </Link>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a href={`/api/orders/${order.id}/pdf?type=bc`} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm">
              <FileText className="h-4 w-4 text-brand-red" /> Bon de commande PDF
            </Button>
          </a>
          <a href={`/api/orders/${order.id}/pdf?type=bl`} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm">
              <Truck className="h-4 w-4 text-brand-red" /> Bon de livraison PDF
            </Button>
          </a>
          {order.techPackPath && (
            <Button variant="secondary" size="sm" onClick={openTechPack}>
              Dossier technique
            </Button>
          )}
        </div>
      </div>

      {/* State Machine Action Bar */}
      {nextStatuses.length > 0 && (
        <Card className="border-brand-red/30 bg-brand-red-light/40">
          <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm font-semibold text-gray-900">
              Actions de workflow autorisées :
            </span>
            <div className="flex flex-wrap gap-2">
              {nextStatuses.map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={st === 'CANCELLED' || st === 'REFUSED' ? 'destructive' : 'default'}
                  onClick={() => setTransitionTarget(st)}
                >
                  Passer à : {ORDER_STATUS_LABELS_FR[st]}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">Quantité commandée</p>
            <p className="text-xl font-bold mt-1">{order.totalQuantity} pcs</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">Quantité livrée</p>
            <p className="text-xl font-bold mt-1 text-emerald-700">
              {order.deliveredQuantity} / {order.totalQuantity}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">Montant HT</p>
            <p className="text-xl font-bold mt-1 text-brand-red">
              {formatCurrency(order.totalAmount)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">Échéance</p>
            <p className="text-xl font-bold mt-1">{formatDate(order.deadline)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 cols: Nomenclature/Operations + Stages + Matrix + Deliveries */}
        <div className="space-y-6 lg:col-span-2">
          {/* Nomenclature, Operations & Expected Delivery Conditions */}
          <Card className="border-gray-200">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Package className="h-4 w-4 text-brand-red" />
                  Nomenclature, Opérations &amp; État de livraison attendu
                </CardTitle>
                <Badge variant={DELIVERY_CONDITION_BADGE[order.expectedDeliveryCondition || 'PACKED_READY']}>
                  {DELIVERY_CONDITION_LABELS_FR[order.expectedDeliveryCondition || 'PACKED_READY']}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {order.deliveryConditions && (
                <div className="rounded-md border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-950">
                  <strong>Consigne de livraison :</strong> {order.deliveryConditions}
                </div>
              )}

              {order.nonComplianceConsequences && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-900 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-brand-red mt-0.5" />
                  <div>
                    <strong className="block">Conséquences en cas de non-conformité / éléments manquants :</strong>
                    <span>{order.nonComplianceConsequences}</span>
                  </div>
                </div>
              )}

              {/* Assigned Operations */}
              {Array.isArray(order.assignedOperations) && order.assignedOperations.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-600 mb-2 flex items-center gap-1.5">
                    <ListChecks className="h-3.5 w-3.5 text-brand-red" />
                    Opérations de la pièce (gamme opératoire)
                  </h4>
                  <div className="space-y-1.5">
                    {order.assignedOperations.map((op, i) => (
                      <div
                        key={i}
                        className="flex flex-wrap items-center justify-between gap-2 rounded border border-gray-200 bg-white px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-mono text-gray-400 me-1.5">{op.step}.</span>
                          <span className="font-semibold text-gray-900">{op.name}</span>
                          {op.description && (
                            <span className="block text-[11px] text-gray-500 ps-4">{op.description}</span>
                          )}
                        </div>
                        <Badge variant={op.assignedTo === 'SUBCONTRACTOR' ? 'default' : 'neutral'}>
                          {op.assignedTo === 'SUBCONTRACTOR' ? 'À faire par l’atelier' : 'Fait chez Tenue Pro'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Nomenclature Table */}
              {Array.isArray(order.orderNomenclature) && order.orderNomenclature.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-600 mb-2">
                    Nomenclature complète de la pièce
                  </h4>
                  <div className="overflow-x-auto rounded border border-gray-200">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                        <tr>
                          <th className="px-3 py-2 text-start">Composant / Fourniture</th>
                          <th className="px-3 py-2 text-end">Qté / pièce</th>
                          <th className="px-3 py-2 text-end">Total lot</th>
                          <th className="px-3 py-2 text-end">Fournisseur</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {order.orderNomenclature.map((item, idx) => (
                          <tr key={idx}>
                            <td className="px-3 py-2">
                              <span className="font-medium text-gray-900">{item.component}</span>
                              {item.notes && (
                                <span className="block text-[11px] text-gray-500">{item.notes}</span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-end">
                              {item.quantityPerPiece} {item.unit}
                            </td>
                            <td className="px-3 py-2 text-end font-semibold">
                              {(item.quantityPerPiece * order.totalQuantity).toFixed(1)} {item.unit}
                            </td>
                            <td className="px-3 py-2 text-end">
                              <Badge variant={item.suppliedBy === 'TENUE_PRO' ? 'info' : 'warning'}>
                                {item.suppliedBy === 'TENUE_PRO' ? 'Tenue Pro' : 'Atelier'}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Production Stages */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Suivi des étapes de production</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {order.stages.map((st) => {
                const pct = st.targetQuantity > 0 ? Math.round((st.completedQuantity / st.targetQuantity) * 100) : 0;
                return (
                  <StageRow
                    key={st.id}
                    stage={st}
                    pct={pct}
                    busy={busy}
                    onSave={handleStageUpdate}
                  />
                );
              })}
            </CardContent>
          </Card>

          {/* Size/Color Matrix */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Répartition Tailles × Couleurs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="py-2 text-start">Couleur</th>
                      <th className="py-2 text-start">Détail par taille</th>
                      <th className="py-2 text-end">Sous-total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {Object.entries(order.quantityMatrix || {}).map(([color, sizes]) => {
                      const sub = Object.values(sizes).reduce((a, b) => a + Number(b || 0), 0);
                      return (
                        <tr key={color}>
                          <td className="py-2 font-medium">{color}</td>
                          <td className="py-2 text-xs text-gray-600">
                            {Object.entries(sizes)
                              .filter(([, q]) => Number(q) > 0)
                              .map(([sz, q]) => `${sz}: ${q}`)
                              .join(' • ')}
                          </td>
                          <td className="py-2 text-end font-semibold">{sub} pcs</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {order.instructions && (
                <div className="mt-4 rounded-md bg-gray-50 p-3 text-xs text-gray-700">
                  <strong>Instructions :</strong> {order.instructions}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Partial / Full Deliveries */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Livraisons (partielles &amp; finales)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {canRecordDelivery && order.deliveredQuantity < order.totalQuantity && (
                <form onSubmit={handleDelivery} className="space-y-3 rounded-md border border-gray-200 bg-gray-50 p-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="del-qty">Quantité reçue</Label>
                      <Input
                        id="del-qty"
                        type="number"
                        min={1}
                        max={order.totalQuantity - order.deliveredQuantity}
                        value={deliveryQty}
                        onChange={(e) => setDeliveryQty(Number(e.target.value))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="del-cond">État réel à la réception</Label>
                      <Select
                        id="del-cond"
                        value={receivedCondition}
                        onChange={(e) => {
                          const val = e.target.value as DeliveryCondition;
                          setReceivedCondition(val);
                          setIsConditionCompliant(val === order.expectedDeliveryCondition);
                        }}
                      >
                        {Object.entries(DELIVERY_CONDITION_LABELS_FR).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-gray-800">
                    <input
                      type="checkbox"
                      checked={isConditionCompliant}
                      onChange={(e) => setIsConditionCompliant(e.target.checked)}
                      className="h-4 w-4 accent-brand-red"
                    />
                    Livraison conforme à l’état attendu (finition, emballage et accessoires complets)
                  </label>

                  {!isConditionCompliant && (
                    <div className="space-y-2 rounded border border-red-200 bg-white p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-brand-red">
                          Éléments manquants / Finition ou emballage absent
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setMissingDetails((prev) => [
                              ...prev,
                              { item: 'Boutons manquants', missingQty: 10, notes: '' },
                            ])
                          }
                          className="text-xs font-semibold text-brand-red hover:underline"
                        >
                          + Ajouter un manquement
                        </button>
                      </div>
                      {missingDetails.map((m, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-1.5 text-xs">
                          <Input
                            value={m.item}
                            onChange={(e) =>
                              setMissingDetails((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, item: e.target.value } : x))
                              )
                            }
                            placeholder="Ex: Boutons, Emballage, Finition..."
                            className="col-span-5 h-8 text-xs"
                          />
                          <Input
                            type="number"
                            min={0}
                            value={m.missingQty}
                            onChange={(e) =>
                              setMissingDetails((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, missingQty: Number(e.target.value) } : x
                                )
                              )
                            }
                            placeholder="Qté"
                            className="col-span-2 h-8 text-xs"
                          />
                          <Input
                            value={m.notes || ''}
                            onChange={(e) =>
                              setMissingDetails((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, notes: e.target.value } : x))
                              )
                            }
                            placeholder="Détail"
                            className="col-span-4 h-8 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setMissingDetails((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="col-span-1 text-red-600 font-bold"
                          >
                            ×
                          </button>
                        </div>
                      ))}

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
                        <div>
                          <Label>Conséquence appliquée</Label>
                          <Select
                            value={consequenceApplied}
                            onChange={(e) => setConsequenceApplied(e.target.value)}
                            className="h-8 text-xs"
                          >
                            {Object.entries(CONSEQUENCE_LABELS_FR).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div>
                          <Label>Déduction automatique (TND)</Label>
                          <Input
                            type="number"
                            step="0.5"
                            min={0}
                            value={deductionAmount}
                            onChange={(e) => setDeductionAmount(Number(e.target.value))}
                            className="h-8 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <Label htmlFor="del-notes">Observation</Label>
                      <Input
                        id="del-notes"
                        value={deliveryNotes}
                        onChange={(e) => setDeliveryNotes(e.target.value)}
                        placeholder="Ex: 1er lot reçu, manque boutons sur 6 vestes"
                      />
                    </div>
                    <div className="flex items-end">
                      <Button type="submit" disabled={busy} className="w-full">
                        Enregistrer livraison
                      </Button>
                    </div>
                  </div>
                </form>
              )}

              {order.deliveries.length === 0 ? (
                <p className="text-sm text-gray-500">Aucune livraison enregistrée pour cette commande.</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {order.deliveries.map((d) => (
                    <div key={d.id} className="py-3 text-sm space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold">{d.deliveryNumber}</p>
                          <p className="text-xs text-gray-500">
                            {formatDateTime(d.deliveredAt)} {d.notes ? `• ${d.notes}` : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={DELIVERY_CONDITION_BADGE[d.receivedCondition || 'PACKED_READY']}>
                            {DELIVERY_CONDITION_LABELS_FR[d.receivedCondition || 'PACKED_READY']}
                          </Badge>
                          <Badge variant={d.isPartial ? 'warning' : 'success'}>
                            {d.quantity} pcs ({d.isPartial ? 'Partielle' : 'Complète'})
                          </Badge>
                        </div>
                      </div>
                      {Array.isArray(d.missingDetails) && d.missingDetails.length > 0 && (
                        <div className="rounded bg-red-50 px-2.5 py-1.5 text-xs text-red-900">
                          <strong>Éléments manquants :</strong>{' '}
                          {d.missingDetails
                            .map((m) => `${m.item} (${m.missingQty})${m.notes ? ` — ${m.notes}` : ''}`)
                            .join(' | ')}
                          {d.deductionAmount > 0 && (
                            <span className="ms-2 font-bold text-brand-red">
                              • Déduction appliquée : -{formatCurrency(d.deductionAmount)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Comments + Status History */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-brand-red" /> Fil de discussion
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 max-h-80 overflow-y-auto pe-1">
                {order.comments.length === 0 ? (
                  <p className="text-xs text-gray-500">Aucun message pour le moment.</p>
                ) : (
                  order.comments.map((c) => (
                    <div
                      key={c.id}
                      className={`rounded-md p-3 text-xs ${
                        c.isInternal
                          ? 'border border-amber-200 bg-amber-50'
                          : 'border border-gray-200 bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold text-gray-900">
                        <span>{c.author.name}</span>
                        {c.isInternal && <Badge variant="warning">Interne</Badge>}
                      </div>
                      <p className="mt-1 text-gray-700 whitespace-pre-wrap">{c.content}</p>
                      <p className="mt-1 text-[10px] text-gray-400">{formatDateTime(c.createdAt)}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddComment} className="space-y-2 border-t border-gray-100 pt-3">
                <Textarea
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Écrire un message..."
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs text-gray-600">
                    <input
                      type="checkbox"
                      checked={isInternalComment}
                      onChange={(e) => setIsInternalComment(e.target.checked)}
                      className="accent-brand-red"
                    />
                    Note interne (masquée à l’atelier)
                  </label>
                  <Button type="submit" size="sm" disabled={busy}>
                    <Send className="h-3.5 w-3.5" /> Envoyer
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-4 w-4 text-brand-red" /> Historique des statuts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 border-s-2 border-gray-200 ps-4">
                {order.statusHistory.map((h) => (
                  <li key={h.id} className="text-xs">
                    <p className="font-semibold text-gray-900">
                      {ORDER_STATUS_LABELS_FR[h.toStatus]}
                    </p>
                    {h.reason && <p className="text-gray-600">{h.reason}</p>}
                    <p className="text-[11px] text-gray-400">
                      {h.changedBy.name} • {formatDateTime(h.createdAt)}
                    </p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Transition Confirmation */}
      <ConfirmDialog
        open={transitionTarget !== null}
        onClose={() => setTransitionTarget(null)}
        onConfirm={handleTransition}
        loading={busy}
        destructive={transitionTarget === 'CANCELLED' || transitionTarget === 'REFUSED'}
        title={`Confirmer le passage à "${transitionTarget ? ORDER_STATUS_LABELS_FR[transitionTarget] : ''}"`}
        message="Cette action sera enregistrée dans l'historique de la commande."
      />
    </div>
  );
}

function StageRow({
  stage,
  pct,
  busy,
  onSave,
}: {
  stage: OrderDetailData['stages'][number];
  pct: number;
  busy: boolean;
  onSave: (stage: string, qty: number, photoFile?: File | null) => Promise<void>;
}) {
  const [qty, setQty] = React.useState(stage.completedQuantity);
  const fileRef = React.useRef<HTMLInputElement>(null);

  return (
    <div className="rounded-md border border-gray-200 p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {stage.status === 'COMPLETED' && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
          <span className="text-sm font-semibold text-gray-900">
            {STAGE_LABELS[stage.stage] || stage.stage}
          </span>
          <Badge variant={stage.status === 'COMPLETED' ? 'success' : stage.status === 'IN_PROGRESS' ? 'warning' : 'neutral'}>
            {pct}%
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={stage.targetQuantity}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="w-20 rounded border border-gray-300 px-2 py-1 text-xs"
            aria-label={`Quantité réalisée ${stage.stage}`}
          />
          <span className="text-xs text-gray-500">/ {stage.targetQuantity}</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onSave(stage.stage, qty, f);
            }}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            title="Ajouter photo preuve"
          >
            <Camera className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => onSave(stage.stage, qty, null)}
          >
            Valider
          </Button>
        </div>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full transition-all ${pct >= 100 ? 'bg-emerald-600' : 'bg-brand-red'}`}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
      {stage.photoPaths.length > 0 && (
        <p className="text-[11px] text-gray-500">
          {stage.photoPaths.length} photo(s) preuve enregistrée(s)
        </p>
      )}
    </div>
  );
}
