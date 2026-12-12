'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import {
  ClipboardList,
  Eye,
  FileText,
  Kanban,
  List,
  Plus,
  AlertTriangle,
} from 'lucide-react';
import type { DeliveryCondition, OrderStatus } from '@prisma/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { DataTable } from '@/components/ui/data-table';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  ORDER_STATUS_LABELS_FR,
  ORDER_STATUS_BADGE_VARIANT,
} from '@/lib/order-state-machine';
import {
  DEFAULT_CONSEQUENCE_BY_CONDITION,
  DELIVERY_CONDITION_LABELS_FR,
  type NomenclatureItem,
  type PieceOperationItem,
} from '@/lib/nomenclature';

export interface OrderRow {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  priority: string;
  totalQuantity: number;
  deliveredQuantity: number;
  unitPrice: number;
  totalAmount: number;
  deadline: string;
  subcontractor: { id: string; companyName: string; code: string };
  productModel: { id: string; name: string; code: string };
}

interface SubcontractorOption {
  id: string;
  companyName: string;
  status: string;
}

interface ProductModelOption {
  id: string;
  code: string;
  name: string;
  defaultUnitPrice: number;
  sizes: string[];
  colors: string[];
  defaultNomenclature?: NomenclatureItem[] | null;
  defaultOperations?: PieceOperationItem[] | null;
}

const KANBAN_COLUMNS: { id: OrderStatus; label: string }[] = [
  { id: 'DRAFT', label: 'Brouillon' },
  { id: 'SENT', label: 'Envoyée' },
  { id: 'ACCEPTED', label: 'Acceptée' },
  { id: 'MATERIAL_DELIVERED', label: 'Matière livrée' },
  { id: 'IN_PRODUCTION', label: 'En production' },
  { id: 'READY_FOR_INSPECTION', label: 'Prête contrôle' },
  { id: 'INSPECTED', label: 'Contrôlée' },
  { id: 'DELIVERED', label: 'Livrée' },
  { id: 'INVOICED', label: 'Facturée' },
  { id: 'PAID', label: 'Payée' },
];

export function OrdersClient({
  orders,
  subcontractors,
  productModels,
  canCreate,
}: {
  orders: OrderRow[];
  subcontractors: SubcontractorOption[];
  productModels: ProductModelOption[];
  canCreate: boolean;
}) {
  const router = useRouter();
  const [view, setView] = React.useState<'list' | 'kanban'>('list');
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [modalOpen, setModalOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const defaultModel = productModels[0];
  const [selectedModelId, setSelectedModelId] = React.useState(defaultModel?.id || '');
  const [subcontractorId, setSubcontractorId] = React.useState(
    subcontractors.find((s) => s.status === 'ACTIVE')?.id || ''
  );
  const [unitPrice, setUnitPrice] = React.useState(defaultModel?.defaultUnitPrice || 12);
  const [deadline, setDeadline] = React.useState(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [priority, setPriority] = React.useState<'LOW' | 'NORMAL' | 'HIGH' | 'URGENT'>('NORMAL');
  const [instructions, setInstructions] = React.useState('');
  const [expectedDeliveryCondition, setExpectedDeliveryCondition] = React.useState<
    'PACKED_READY' | 'NEEDS_PACKAGING' | 'NEEDS_FINITION' | 'SEMI_FINISHED'
  >('PACKED_READY');
  const [orderNomenclature, setOrderNomenclature] = React.useState<NomenclatureItem[]>(
    () => (defaultModel?.defaultNomenclature as NomenclatureItem[] | null) || []
  );
  const [assignedOperations, setAssignedOperations] = React.useState<PieceOperationItem[]>(
    () => (defaultModel?.defaultOperations as PieceOperationItem[] | null) || []
  );
  const [deliveryConditions, setDeliveryConditions] = React.useState(
    'Livrer les pièces repassées, boutons posés, fils coupés et emballées individuellement par taille.'
  );
  const [nonComplianceConsequences, setNonComplianceConsequences] = React.useState(
    DEFAULT_CONSEQUENCE_BY_CONDITION.PACKED_READY
  );
  const [sendImmediately, setSendImmediately] = React.useState(true);
  const [techPackFile, setTechPackFile] = React.useState<File | null>(null);
  const [matrix, setMatrix] = React.useState<Record<string, Record<string, number>>>(() => {
    const init: Record<string, Record<string, number>> = {};
    if (defaultModel) {
      const firstColor = defaultModel.colors[0] || 'Blanc';
      init[firstColor] = {};
      for (const s of defaultModel.sizes) init[firstColor][s] = 20;
    }
    return init;
  });

  const activeModel = productModels.find((m) => m.id === selectedModelId) || defaultModel;

  const handleModelChange = (modelId: string) => {
    setSelectedModelId(modelId);
    const m = productModels.find((x) => x.id === modelId);
    if (m) {
      setUnitPrice(m.defaultUnitPrice);
      setOrderNomenclature((m.defaultNomenclature as NomenclatureItem[] | null) || []);
      setAssignedOperations((m.defaultOperations as PieceOperationItem[] | null) || []);
      const next: Record<string, Record<string, number>> = {};
      for (const color of m.colors.slice(0, 2)) {
        next[color] = {};
        for (const sz of m.sizes) next[color][sz] = color === m.colors[0] ? 20 : 0;
      }
      setMatrix(next);
    }
  };

  const handleConditionChange = (
    cond: 'PACKED_READY' | 'NEEDS_PACKAGING' | 'NEEDS_FINITION' | 'SEMI_FINISHED'
  ) => {
    setExpectedDeliveryCondition(cond);
    setNonComplianceConsequences(DEFAULT_CONSEQUENCE_BY_CONDITION[cond as DeliveryCondition]);
    if (cond === 'PACKED_READY') {
      setDeliveryConditions(
        'Livrer les pièces repassées, boutons/fermetures posés, fils coupés et emballées individuellement par taille.'
      );
    } else if (cond === 'NEEDS_PACKAGING') {
      setDeliveryConditions(
        'Livrer les pièces finies et repassées en vrac triées par taille (emballage effectué chez Tenue Pro).'
      );
    } else if (cond === 'NEEDS_FINITION') {
      setDeliveryConditions(
        'Livrer les pièces assemblées propres ; pose des boutons, coupe-fils et emballage assurés par Tenue Pro.'
      );
    } else {
      setDeliveryConditions('Livrer les pièces semi-finies selon les opérations cochées ci-dessus.');
    }
  };

  const updateMatrixCell = (color: string, size: string, val: number) => {
    setMatrix((prev) => ({
      ...prev,
      [color]: {
        ...(prev[color] || {}),
        [size]: Math.max(0, Number.isNaN(val) ? 0 : val),
      },
    }));
  };

  const totalQty = React.useMemo(() => {
    let sum = 0;
    for (const sizes of Object.values(matrix)) {
      for (const q of Object.values(sizes)) sum += Number(q || 0);
    }
    return sum;
  }, [matrix]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalQty <= 0) {
      toast.error('Saisissez au moins une quantité dans la matrice tailles/couleurs');
      return;
    }
    setSaving(true);
    try {
      let techPackPath: string | null = null;
      if (techPackFile) {
        const fd = new FormData();
        fd.append('file', techPackFile);
        fd.append('bucket', 'tech-packs');
        fd.append('prefix', 'orders');
        const upRes = await fetch('/api/files/upload', { method: 'POST', body: fd });
        const upJson = await upRes.json();
        if (!upRes.ok) {
          toast.error(upJson.error || 'Erreur upload dossier technique');
          setSaving(false);
          return;
        }
        techPackPath = upJson.path;
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productModelId: selectedModelId,
          subcontractorId,
          priority,
          quantityMatrix: matrix,
          unitPrice,
          deadline,
          techPackPath,
          instructions,
          expectedDeliveryCondition,
          orderNomenclature,
          assignedOperations,
          deliveryConditions,
          nonComplianceConsequences,
          sendImmediately,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erreur lors de la création');
        return;
      }
      toast.success(`Commande ${json.orderNumber} créée`);
      setModalOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const filteredOrders = React.useMemo(() => {
    if (statusFilter === 'ALL') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const now = Date.now();
  const isLate = (o: OrderRow) =>
    !['DELIVERED', 'INVOICED', 'PAID', 'CANCELLED', 'REFUSED', 'DRAFT'].includes(o.status) &&
    new Date(o.deadline).getTime() < now;

  const columns: ColumnDef<OrderRow>[] = [
    {
      accessorKey: 'orderNumber',
      header: 'N° Commande',
      cell: ({ row }) => (
        <div>
          <Link
            href={`/orders/${row.original.id}`}
            className="font-semibold text-gray-900 hover:text-brand-red"
          >
            {row.original.orderNumber}
          </Link>
          {isLate(row.original) && (
            <span className="ms-2 inline-flex items-center gap-0.5 text-[11px] font-bold text-brand-red">
              <AlertTriangle className="h-3 w-3" /> Retard
            </span>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'subcontractor.companyName',
      header: 'Sous-traitant',
      cell: ({ row }) => row.original.subcontractor.companyName,
    },
    {
      accessorKey: 'productModel.name',
      header: 'Modèle',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-gray-900">{row.original.productModel.name}</p>
          <p className="text-xs text-gray-500">{row.original.productModel.code}</p>
        </div>
      ),
    },
    {
      accessorKey: 'totalQuantity',
      header: 'Quantité',
      cell: ({ row }) => (
        <span>
          <strong>{row.original.totalQuantity}</strong> pcs
          {row.original.deliveredQuantity > 0 && (
            <span className="text-xs text-gray-500 block">
              Livré: {row.original.deliveredQuantity}
            </span>
          )}
        </span>
      ),
    },
    {
      accessorKey: 'totalAmount',
      header: 'Montant HT',
      cell: ({ row }) => formatCurrency(row.original.totalAmount),
    },
    {
      accessorKey: 'deadline',
      header: 'Échéance',
      cell: ({ row }) => (
        <span className={isLate(row.original) ? 'font-bold text-brand-red' : ''}>
          {formatDate(row.original.deadline)}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Statut',
      cell: ({ row }) => (
        <Badge variant={ORDER_STATUS_BADGE_VARIANT[row.original.status]}>
          {ORDER_STATUS_LABELS_FR[row.original.status]}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Link href={`/orders/${row.original.id}`}>
            <Button size="sm" variant="outline">
              <Eye className="h-3.5 w-3.5" /> Détails
            </Button>
          </Link>
          <a
            href={`/api/orders/${row.original.id}/pdf?type=bc`}
            target="_blank"
            rel="noopener noreferrer"
            title="Bon de commande PDF"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-gray-700 hover:border-brand-red hover:text-brand-red"
          >
            <FileText className="h-3.5 w-3.5" />
          </a>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-brand-red" />
            Commandes de sous-traitance
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestion des ordres de fabrication, matrice tailles/couleurs, bons de commande et livraisons
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-gray-300 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setView('list')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-xs font-medium ${
                view === 'list' ? 'bg-brand-red text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Liste
            </button>
            <button
              type="button"
              onClick={() => setView('kanban')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-xs font-medium ${
                view === 'kanban' ? 'bg-brand-red text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" /> Kanban
            </button>
          </div>
          {canCreate && (
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> Nouvelle commande
            </Button>
          )}
        </div>
      </div>

      {view === 'list' ? (
        <DataTable
          columns={columns}
          data={filteredOrders}
          searchPlaceholder="Rechercher par n°, atelier, modèle..."
          exportFilename="tenuepro-commandes.csv"
          exportHeaders={['N° Commande', 'Sous-traitant', 'Modèle', 'Quantité', 'Livré', 'Montant HT', 'Échéance', 'Statut']}
          exportRowMapper={(r) => [
            r.orderNumber,
            r.subcontractor.companyName,
            r.productModel.name,
            r.totalQuantity,
            r.deliveredQuantity,
            r.totalAmount,
            formatDate(r.deadline),
            ORDER_STATUS_LABELS_FR[r.status],
          ]}
          toolbarExtra={
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 w-48"
              aria-label="Filtrer par statut"
            >
              <option value="ALL">Tous les statuts</option>
              {Object.entries(ORDER_STATUS_LABELS_FR).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          }
        />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {KANBAN_COLUMNS.map((col) => {
            const colOrders = orders.filter((o) => o.status === col.id);
            return (
              <div
                key={col.id}
                className="w-64 shrink-0 rounded-lg border border-gray-200 bg-gray-50/70 p-3"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-serif text-xs font-bold text-gray-800">{col.label}</span>
                  <Badge variant="neutral">{colOrders.length}</Badge>
                </div>
                <div className="space-y-2.5">
                  {colOrders.map((o) => (
                    <Link
                      key={o.id}
                      href={`/orders/${o.id}`}
                      className="block rounded-md border border-gray-200 bg-white p-3 shadow-sm hover:border-brand-red transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-gray-900">{o.orderNumber}</span>
                        {isLate(o) && <Badge variant="danger">Retard</Badge>}
                      </div>
                      <p className="mt-1 text-xs font-medium text-gray-800 truncate">
                        {o.productModel.name}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">
                        {o.subcontractor.companyName}
                      </p>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-gray-600">
                        <span>{o.totalQuantity} pcs</span>
                        <span>{formatDate(o.deadline)}</span>
                      </div>
                    </Link>
                  ))}
                  {colOrders.length === 0 && (
                    <p className="py-4 text-center text-xs text-gray-400">Aucune commande</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Order Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Créer une commande de sous-traitance"
        description="Définissez le modèle, le sous-traitant et la matrice quantités par couleur et taille."
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="ord-model">Modèle produit *</Label>
              <Select
                id="ord-model"
                value={selectedModelId}
                onChange={(e) => handleModelChange(e.target.value)}
              >
                {productModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code} — {m.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="ord-sc">Sous-traitant *</Label>
              <Select
                id="ord-sc"
                value={subcontractorId}
                onChange={(e) => setSubcontractorId(e.target.value)}
              >
                {subcontractors
                  .filter((s) => s.status !== 'BLACKLISTED')
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.companyName} {s.status === 'SUSPENDED' ? '(Suspendu)' : ''}
                    </option>
                  ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="ord-price">Prix unitaire HT (TND) *</Label>
              <Input
                id="ord-price"
                type="number"
                step="0.01"
                min="0.1"
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(Number(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="ord-deadline">Date limite de livraison *</Label>
              <Input
                id="ord-deadline"
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="ord-prio">Priorité</Label>
              <Select
                id="ord-prio"
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT')}
              >
                <option value="LOW">Basse</option>
                <option value="NORMAL">Normale</option>
                <option value="HIGH">Haute</option>
                <option value="URGENT">Urgente</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="ord-tp">Dossier technique (Tech pack PDF/Image)</Label>
              <Input
                id="ord-tp"
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp"
                onChange={(e) => setTechPackFile(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>

          {/* Size / Color Matrix */}
          {activeModel && (
            <div className="rounded-lg border border-gray-200 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-900">
                  Matrice Tailles × Couleurs
                </span>
                <span className="text-xs font-bold text-brand-red">
                  Total : {totalQty} pièces ({formatCurrency(totalQty * unitPrice)})
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-500">
                      <th className="py-1.5 text-start">Couleur</th>
                      {activeModel.sizes.map((sz) => (
                        <th key={sz} className="px-1.5 py-1.5 text-center">
                          {sz}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activeModel.colors.map((color) => (
                      <tr key={color} className="border-b border-gray-100 last:border-0">
                        <td className="py-1.5 font-medium text-gray-800">{color}</td>
                        {activeModel.sizes.map((sz) => (
                          <td key={sz} className="px-1 py-1">
                            <input
                              type="number"
                              min={0}
                              value={matrix[color]?.[sz] ?? 0}
                              onChange={(e) =>
                                updateMatrixCell(color, sz, parseInt(e.target.value, 10))
                              }
                              className="w-16 rounded border border-gray-300 px-2 py-1 text-center text-xs focus:border-brand-red focus:outline-none"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Expected Delivery Condition, Nomenclature & Operations */}
          <div className="rounded-lg border border-gray-200 bg-gray-50/60 p-3 space-y-3">
            <div>
              <Label htmlFor="ord-cond">État de livraison attendu (Emballage / Finition) *</Label>
              <Select
                id="ord-cond"
                value={expectedDeliveryCondition}
                onChange={(e) =>
                  handleConditionChange(
                    e.target.value as
                      | 'PACKED_READY'
                      | 'NEEDS_PACKAGING'
                      | 'NEEDS_FINITION'
                      | 'SEMI_FINISHED'
                  )
                }
              >
                <option value="PACKED_READY">{DELIVERY_CONDITION_LABELS_FR.PACKED_READY}</option>
                <option value="NEEDS_PACKAGING">{DELIVERY_CONDITION_LABELS_FR.NEEDS_PACKAGING}</option>
                <option value="NEEDS_FINITION">{DELIVERY_CONDITION_LABELS_FR.NEEDS_FINITION}</option>
                <option value="SEMI_FINISHED">{DELIVERY_CONDITION_LABELS_FR.SEMI_FINISHED}</option>
              </Select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <Label className="mb-0">Gamme opératoire (qui fait chaque opération ?)</Label>
                <button
                  type="button"
                  onClick={() =>
                    setAssignedOperations((prev) => [
                      ...prev,
                      {
                        step: prev.length + 1,
                        name: 'Nouvelle opération',
                        assignedTo: 'SUBCONTRACTOR',
                        description: '',
                      },
                    ])
                  }
                  className="text-xs font-semibold text-brand-red hover:underline"
                >
                  + Ajouter opération
                </button>
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {assignedOperations.map((op, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs bg-white p-1.5 rounded border border-gray-200">
                    <span className="font-mono text-gray-400 w-5">{op.step}.</span>
                    <input
                      type="text"
                      value={op.name}
                      onChange={(e) =>
                        setAssignedOperations((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                        )
                      }
                      className="flex-1 border-0 text-xs focus:outline-none"
                    />
                    <select
                      value={op.assignedTo}
                      onChange={(e) =>
                        setAssignedOperations((prev) =>
                          prev.map((x, i) =>
                            i === idx
                              ? { ...x, assignedTo: e.target.value as 'SUBCONTRACTOR' | 'TENUE_PRO' }
                              : x
                          )
                        )
                      }
                      className="rounded border border-gray-300 px-1.5 py-0.5 text-[11px]"
                    >
                      <option value="SUBCONTRACTOR">Sous-traitant</option>
                      <option value="TENUE_PRO">Tenue Pro (interne)</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <Label className="mb-0">Nomenclature remise / attendue par pièce</Label>
                <button
                  type="button"
                  onClick={() =>
                    setOrderNomenclature((prev) => [
                      ...prev,
                      {
                        component: 'Boutons / Accessoire',
                        category: 'Mercerie',
                        quantityPerPiece: 1,
                        unit: 'pièce',
                        suppliedBy: 'TENUE_PRO',
                      },
                    ])
                  }
                  className="text-xs font-semibold text-brand-red hover:underline"
                >
                  + Ajouter élément
                </button>
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {orderNomenclature.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5 items-center text-xs bg-white p-1.5 rounded border border-gray-200">
                    <input
                      type="text"
                      value={item.component}
                      onChange={(e) =>
                        setOrderNomenclature((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, component: e.target.value } : x))
                        )
                      }
                      className="col-span-6 border-0 text-xs focus:outline-none"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={item.quantityPerPiece}
                      onChange={(e) =>
                        setOrderNomenclature((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, quantityPerPiece: Number(e.target.value) } : x
                          )
                        )
                      }
                      className="col-span-2 rounded border border-gray-300 px-1 py-0.5 text-center text-xs"
                    />
                    <select
                      value={item.suppliedBy}
                      onChange={(e) =>
                        setOrderNomenclature((prev) =>
                          prev.map((x, i) =>
                            i === idx
                              ? { ...x, suppliedBy: e.target.value as 'TENUE_PRO' | 'SUBCONTRACTOR' }
                              : x
                          )
                        )
                      }
                      className="col-span-3 rounded border border-gray-300 px-1 py-0.5 text-[11px]"
                    >
                      <option value="TENUE_PRO">Fourni Tenue Pro</option>
                      <option value="SUBCONTRACTOR">Fourni Atelier</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setOrderNomenclature((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="col-span-1 text-red-600 font-bold text-center"
                      title="Retirer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="ord-deliv-cond">Consignes de livraison</Label>
              <Textarea
                id="ord-deliv-cond"
                rows={2}
                value={deliveryConditions}
                onChange={(e) => setDeliveryConditions(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="ord-conseq">Conséquences si livraison incomplète / sans finition ou emballage</Label>
              <Textarea
                id="ord-conseq"
                rows={2}
                value={nonComplianceConsequences}
                onChange={(e) => setNonComplianceConsequences(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="ord-instr">Instructions complémentaires</Label>
            <Textarea
              id="ord-instr"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Ex: Broderie logo poitrine gauche 8cm, étiquette Tenue Pro au col..."
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={sendImmediately}
              onChange={(e) => setSendImmediately(e.target.checked)}
              className="h-4 w-4 accent-brand-red"
            />
            Envoyer immédiatement au sous-traitant (statut Envoyée)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Création...' : 'Créer la commande'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
