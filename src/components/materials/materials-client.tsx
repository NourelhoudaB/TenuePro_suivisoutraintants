'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Boxes, Plus, ArrowRightLeft, Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { DataTable } from '@/components/ui/data-table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { formatCurrency, formatDateTime } from '@/lib/utils';

interface MaterialItem {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  color: string | null;
  currentStock: number;
  minStock: number;
  unitCost: number;
  supplier: string | null;
}

interface MovementItem {
  id: string;
  type: string;
  quantity: number;
  confirmedBySubcontractor: boolean;
  notes: string | null;
  createdAt: string;
  material: { code: string; name: string; unit: string };
  subcontractor: { companyName: string } | null;
  order: { orderNumber: string } | null;
}

interface ReconciliationRow {
  orderNumber: string;
  subcontractor: string;
  materialName: string;
  unit: string;
  theoretical: number;
  sent: number;
  returned: number;
  consumed: number;
  waste: number;
  variance: number;
}

export function MaterialsClient({
  materials,
  movements,
  reconciliation,
  subcontractors,
  orders,
  canEdit,
}: {
  materials: MaterialItem[];
  movements: MovementItem[];
  reconciliation: ReconciliationRow[];
  subcontractors: { id: string; companyName: string }[];
  orders: { id: string; orderNumber: string; subcontractorId: string }[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState<'stock' | 'movements' | 'reconciliation'>('stock');
  const [matModal, setMatModal] = React.useState(false);
  const [mvModal, setMvModal] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [matForm, setMatForm] = React.useState({
    code: '',
    name: '',
    category: 'FABRIC',
    unit: 'METER',
    color: '',
    currentStock: 0,
    minStock: 50,
    unitCost: 10,
    supplier: '',
  });

  const [mvForm, setMvForm] = React.useState({
    materialId: materials[0]?.id || '',
    subcontractorId: subcontractors[0]?.id || '',
    orderId: orders[0]?.id || '',
    type: 'SENT',
    quantity: 50,
    notes: '',
  });

  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(matForm),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erreur création matière');
        return;
      }
      toast.success(`Matière ${json.name} ajoutée`);
      setMatModal(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/materials/movements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mvForm),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erreur mouvement');
        return;
      }
      toast.success('Mouvement de matière enregistré');
      setMvModal(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const stockCols: ColumnDef<MaterialItem>[] = [
    { accessorKey: 'code', header: 'Code' },
    {
      accessorKey: 'name',
      header: 'Matière',
      cell: ({ row }) => (
        <div>
          <p className="font-semibold">{row.original.name}</p>
          <p className="text-xs text-gray-500">{row.original.supplier || '—'}</p>
        </div>
      ),
    },
    { accessorKey: 'category', header: 'Catégorie' },
    {
      accessorKey: 'currentStock',
      header: 'Stock actuel',
      cell: ({ row }) => {
        const low = row.original.currentStock <= row.original.minStock;
        return (
          <span className={low ? 'font-bold text-brand-red' : 'font-semibold'}>
            {row.original.currentStock} {row.original.unit}
            {low && <Badge variant="danger" className="ms-2">Stock bas</Badge>}
          </span>
        );
      },
    },
    {
      accessorKey: 'unitCost',
      header: 'Coût unit.',
      cell: ({ row }) => formatCurrency(row.original.unitCost),
    },
  ];

  const mvCols: ColumnDef<MovementItem>[] = [
    {
      accessorKey: 'createdAt',
      header: 'Date',
      cell: ({ row }) => formatDateTime(row.original.createdAt),
    },
    {
      accessorKey: 'type',
      header: 'Type',
      cell: ({ row }) => {
        const t = row.original.type;
        const variant = t === 'SENT' ? 'warning' : t === 'RETURNED' ? 'success' : t === 'WASTE' ? 'danger' : 'neutral';
        return <Badge variant={variant}>{t}</Badge>;
      },
    },
    {
      accessorKey: 'material.name',
      header: 'Matière',
      cell: ({ row }) => `${row.original.material.name} (${row.original.material.code})`,
    },
    {
      accessorKey: 'quantity',
      header: 'Quantité',
      cell: ({ row }) => `${row.original.quantity} ${row.original.material.unit}`,
    },
    {
      accessorKey: 'subcontractor.companyName',
      header: 'Atelier',
      cell: ({ row }) => row.original.subcontractor?.companyName || '—',
    },
    {
      accessorKey: 'order.orderNumber',
      header: 'Commande',
      cell: ({ row }) => row.original.order?.orderNumber || '—',
    },
    {
      accessorKey: 'confirmedBySubcontractor',
      header: 'Réception atelier',
      cell: ({ row }) =>
        row.original.type === 'SENT' ? (
          <Badge variant={row.original.confirmedBySubcontractor ? 'success' : 'warning'}>
            {row.original.confirmedBySubcontractor ? 'Confirmée' : 'En attente'}
          </Badge>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Boxes className="h-6 w-6 text-brand-red" />
            Matières premières &amp; Réconciliation BOM
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Suivi du stock tissus/fournitures, envois aux ateliers et écarts théorique vs réel
          </p>
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setMatModal(true)}>
              <Plus className="h-4 w-4" /> Nouvelle matière
            </Button>
            <Button onClick={() => setMvModal(true)}>
              <ArrowRightLeft className="h-4 w-4" /> Enregistrer mouvement
            </Button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {[
          { id: 'stock', label: `Stock magasin (${materials.length})` },
          { id: 'movements', label: `Mouvements ateliers (${movements.length})` },
          { id: 'reconciliation', label: `Réconciliation BOM (${reconciliation.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'stock' | 'movements' | 'reconciliation')}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id
                ? 'border-brand-red text-brand-red font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'stock' && (
        <DataTable
          columns={stockCols}
          data={materials}
          searchPlaceholder="Rechercher un tissu, zip, bouton..."
          exportFilename="tenuepro-stock-matieres.csv"
          exportHeaders={['Code', 'Nom', 'Catégorie', 'Stock', 'Unité', 'Stock Min', 'Coût Unit.']}
          exportRowMapper={(r) => [r.code, r.name, r.category, r.currentStock, r.unit, r.minStock, r.unitCost]}
        />
      )}

      {tab === 'movements' && (
        <DataTable
          columns={mvCols}
          data={movements}
          searchPlaceholder="Rechercher par atelier, commande, matière..."
          exportFilename="tenuepro-mouvements-matieres.csv"
          exportHeaders={['Date', 'Type', 'Matière', 'Quantité', 'Atelier', 'Commande', 'Confirmé']}
          exportRowMapper={(r) => [
            formatDateTime(r.createdAt),
            r.type,
            r.material.name,
            r.quantity,
            r.subcontractor?.companyName || '',
            r.order?.orderNumber || '',
            r.confirmedBySubcontractor ? 'Oui' : 'Non',
          ]}
        />
      )}

      {tab === 'reconciliation' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Scale className="h-4 w-4 text-brand-red" />
              Balance matière : Théorique (BOM) vs Envoyé / Consommé / Retourné
            </CardTitle>
            <CardDescription>
              Un écart négatif important indique une surconsommation ou une perte à facturer en déduction.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-3 py-2.5 text-start">Commande</th>
                    <th className="px-3 py-2.5 text-start">Atelier</th>
                    <th className="px-3 py-2.5 text-start">Matière</th>
                    <th className="px-3 py-2.5 text-end">Théorique BOM</th>
                    <th className="px-3 py-2.5 text-end">Envoyé</th>
                    <th className="px-3 py-2.5 text-end">Retourné</th>
                    <th className="px-3 py-2.5 text-end">Perte/Chute</th>
                    <th className="px-3 py-2.5 text-end">Solde net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reconciliation.map((r, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-3 py-2.5 font-semibold">{r.orderNumber}</td>
                      <td className="px-3 py-2.5">{r.subcontractor}</td>
                      <td className="px-3 py-2.5">{r.materialName}</td>
                      <td className="px-3 py-2.5 text-end">{r.theoretical.toFixed(1)} {r.unit}</td>
                      <td className="px-3 py-2.5 text-end">{r.sent.toFixed(1)}</td>
                      <td className="px-3 py-2.5 text-end">{r.returned.toFixed(1)}</td>
                      <td className="px-3 py-2.5 text-end">{r.waste.toFixed(1)}</td>
                      <td className="px-3 py-2.5 text-end">
                        <Badge variant={r.variance > 10 ? 'danger' : r.variance < -10 ? 'warning' : 'success'}>
                          {r.variance > 0 ? `+${r.variance.toFixed(1)}` : r.variance.toFixed(1)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* New Material Modal */}
      <Modal open={matModal} onClose={() => setMatModal(false)} title="Ajouter une matière">
        <form onSubmit={handleCreateMaterial} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Code *</Label>
              <Input required value={matForm.code} onChange={(e) => setMatForm({ ...matForm, code: e.target.value })} placeholder="MAT-GAB-GR" />
            </div>
            <div>
              <Label>Catégorie</Label>
              <Select value={matForm.category} onChange={(e) => setMatForm({ ...matForm, category: e.target.value })}>
                <option value="FABRIC">Tissu</option>
                <option value="ZIPPER">Fermeture éclair</option>
                <option value="BUTTON">Boutons</option>
                <option value="LABEL">Étiquettes</option>
                <option value="THREAD">Fil</option>
                <option value="PACKAGING">Emballage</option>
                <option value="OTHER">Autre</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Désignation *</Label>
            <Input required value={matForm.name} onChange={(e) => setMatForm({ ...matForm, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Unité</Label>
              <Select value={matForm.unit} onChange={(e) => setMatForm({ ...matForm, unit: e.target.value })}>
                <option value="METER">Mètre</option>
                <option value="PIECE">Pièce</option>
                <option value="KG">Kg</option>
                <option value="SPOOL">Bobine</option>
                <option value="ROLL">Rouleau</option>
              </Select>
            </div>
            <div>
              <Label>Stock initial</Label>
              <Input type="number" step="0.1" value={matForm.currentStock} onChange={(e) => setMatForm({ ...matForm, currentStock: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Coût unitaire (TND)</Label>
              <Input type="number" step="0.01" value={matForm.unitCost} onChange={(e) => setMatForm({ ...matForm, unitCost: Number(e.target.value) })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setMatModal(false)}>Annuler</Button>
            <Button type="submit" disabled={saving}>Enregistrer</Button>
          </div>
        </form>
      </Modal>

      {/* New Movement Modal */}
      <Modal open={mvModal} onClose={() => setMvModal(false)} title="Enregistrer un mouvement matière">
        <form onSubmit={handleCreateMovement} className="space-y-3">
          <div>
            <Label>Type de mouvement</Label>
            <Select value={mvForm.type} onChange={(e) => setMvForm({ ...mvForm, type: e.target.value })}>
              <option value="SENT">Envoi vers sous-traitant (Sortie stock)</option>
              <option value="RETURNED">Retour atelier (Entrée stock)</option>
              <option value="CONSUMED">Consommation déclarée</option>
              <option value="WASTE">Perte / Chute</option>
              <option value="ADJUSTMENT">Réapprovisionnement / Ajustement</option>
            </Select>
          </div>
          <div>
            <Label>Matière *</Label>
            <Select value={mvForm.materialId} onChange={(e) => setMvForm({ ...mvForm, materialId: e.target.value })}>
              {materials.map((m) => (
                <option key={m.id} value={m.id}>{m.code} — {m.name} (Stock: {m.currentStock})</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Sous-traitant</Label>
              <Select value={mvForm.subcontractorId} onChange={(e) => setMvForm({ ...mvForm, subcontractorId: e.target.value })}>
                <option value="">— Aucun —</option>
                {subcontractors.map((s) => (
                  <option key={s.id} value={s.id}>{s.companyName}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Commande liée</Label>
              <Select value={mvForm.orderId} onChange={(e) => setMvForm({ ...mvForm, orderId: e.target.value })}>
                <option value="">— Aucune —</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>{o.orderNumber}</option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label>Quantité *</Label>
            <Input type="number" step="0.1" min="0.1" required value={mvForm.quantity} onChange={(e) => setMvForm({ ...mvForm, quantity: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea value={mvForm.notes} onChange={(e) => setMvForm({ ...mvForm, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setMvModal(false)}>Annuler</Button>
            <Button type="submit" disabled={saving}>Enregistrer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
