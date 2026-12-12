'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { ShieldCheck, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { DataTable } from '@/components/ui/data-table';
import { formatDate } from '@/lib/utils';
import { getAqlSampleRecommendation } from '@/lib/scoring';
import { compressImageFile } from '@/lib/image-compress';

interface InspectionRow {
  id: string;
  inspectionNumber: string;
  lotSize: number;
  sampleSize: number;
  aqlLevel: string;
  criticalDefects: number;
  majorDefects: number;
  minorDefects: number;
  decision: 'ACCEPTED' | 'REWORK' | 'REJECTED';
  nonConformityReport: string | null;
  correctiveAction: string | null;
  inspectedAt: string;
  order: { orderNumber: string };
  subcontractor: { companyName: string };
  inspector: { name: string };
}

interface OrderOption {
  id: string;
  orderNumber: string;
  totalQuantity: number;
  subcontractor: { companyName: string };
}

const CHECKLIST_KEYS = [
  { key: 'coutures', label: 'Coutures & surjets solides' },
  { key: 'mesures', label: 'Tolérances de mesures conformes' },
  { key: 'broderie', label: 'Broderie / Impression logo centrée' },
  { key: 'etiquettes', label: 'Étiquettes Tenue Pro & taille' },
  { key: 'repassage', label: 'Repassage & propreté (fils coupés)' },
  { key: 'emballage', label: 'Pliage & emballage par taille' },
];

export function QualityClient({
  inspections,
  orders,
  canCreate,
}: {
  inspections: InspectionRow[];
  orders: OrderOption[];
  canCreate: boolean;
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [orderId, setOrderId] = React.useState(orders[0]?.id || '');
  const [criticalDefects, setCriticalDefects] = React.useState(0);
  const [majorDefects, setMajorDefects] = React.useState(0);
  const [minorDefects, setMinorDefects] = React.useState(0);
  const [decision, setDecision] = React.useState<'ACCEPTED' | 'REWORK' | 'REJECTED'>('ACCEPTED');
  const [nonConformityReport, setNonConformityReport] = React.useState('');
  const [correctiveAction, setCorrectiveAction] = React.useState('');
  const [photoFile, setPhotoFile] = React.useState<File | null>(null);
  const [checklist, setChecklist] = React.useState<Record<string, boolean>>({
    coutures: true,
    mesures: true,
    broderie: true,
    etiquettes: true,
    repassage: true,
    emballage: true,
  });

  const selectedOrder = orders.find((o) => o.id === orderId);
  const aql = getAqlSampleRecommendation(selectedOrder?.totalQuantity || 100);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const photoPaths: string[] = [];
      if (photoFile) {
        const compressed = await compressImageFile(photoFile);
        const fd = new FormData();
        fd.append('file', compressed);
        fd.append('bucket', 'quality-photos');
        fd.append('prefix', 'inspections');
        const upRes = await fetch('/api/files/upload', { method: 'POST', body: fd });
        const upJson = await upRes.json();
        if (upRes.ok) photoPaths.push(upJson.path);
      }

      const res = await fetch('/api/quality', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          criticalDefects,
          majorDefects,
          minorDefects,
          checklist,
          photoPaths,
          decision,
          nonConformityReport,
          correctiveAction,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erreur enregistrement contrôle');
        return;
      }
      toast.success(`Contrôle ${json.inspectionNumber} enregistré — Score sous-traitant recalculé`);
      setModalOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnDef<InspectionRow>[] = [
    { accessorKey: 'inspectionNumber', header: 'N° Contrôle' },
    {
      accessorKey: 'order.orderNumber',
      header: 'Commande',
      cell: ({ row }) => row.original.order.orderNumber,
    },
    {
      accessorKey: 'subcontractor.companyName',
      header: 'Sous-traitant',
      cell: ({ row }) => row.original.subcontractor.companyName,
    },
    {
      id: 'aql',
      header: 'Échantillon AQL',
      cell: ({ row }) => `${row.original.sampleSize} / ${row.original.lotSize} pcs`,
    },
    {
      id: 'defects',
      header: 'Défauts (C/M/m)',
      cell: ({ row }) => (
        <span className="font-mono text-xs">
          {row.original.criticalDefects} / {row.original.majorDefects} / {row.original.minorDefects}
        </span>
      ),
    },
    {
      accessorKey: 'decision',
      header: 'Décision',
      cell: ({ row }) => {
        const d = row.original.decision;
        return (
          <Badge variant={d === 'ACCEPTED' ? 'success' : d === 'REWORK' ? 'warning' : 'danger'}>
            {d === 'ACCEPTED' ? 'Accepté' : d === 'REWORK' ? 'Reprise' : 'Rejeté'}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'inspectedAt',
      header: 'Date',
      cell: ({ row }) => formatDate(row.original.inspectedAt),
    },
    {
      accessorKey: 'inspector.name',
      header: 'Contrôleur',
      cell: ({ row }) => row.original.inspector.name,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-brand-red" />
            Contrôle Qualité (AQL)
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Inspections par échantillonnage AQL 2.5, fiches de non-conformité et mise à jour automatique du score atelier
          </p>
        </div>
        {canCreate && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Nouveau contrôle qualité
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={inspections}
        searchPlaceholder="Rechercher par n°, commande, atelier..."
        exportFilename="tenuepro-controles-qualite.csv"
        exportHeaders={['N° Contrôle', 'Commande', 'Sous-traitant', 'Lot', 'Échantillon', 'Critiques', 'Majeurs', 'Mineurs', 'Décision', 'Date']}
        exportRowMapper={(r) => [
          r.inspectionNumber,
          r.order.orderNumber,
          r.subcontractor.companyName,
          r.lotSize,
          r.sampleSize,
          r.criticalDefects,
          r.majorDefects,
          r.minorDefects,
          r.decision,
          formatDate(r.inspectedAt),
        ]}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nouvelle inspection qualité AQL"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Commande à contrôler *</Label>
            <Select value={orderId} onChange={(e) => setOrderId(e.target.value)}>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} — {o.subcontractor.companyName} ({o.totalQuantity} pcs)
                </option>
              ))}
            </Select>
          </div>

          <div className="rounded-md border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700">
            Recommandation ISO 2859-1 (AQL 2.5) : prélever <strong>{aql.sampleSize} pièces</strong> sur un lot de{' '}
            <strong>{selectedOrder?.totalQuantity || 0}</strong> (maximum toléré :{' '}
            <strong>{aql.maxAllowedMajor} défauts majeurs</strong>).
          </div>

          <div>
            <Label>Checklist de contrôle</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CHECKLIST_KEYS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2 rounded border border-gray-200 px-3 py-2 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checklist[item.key])}
                    onChange={(e) =>
                      setChecklist({ ...checklist, [item.key]: e.target.checked })
                    }
                    className="accent-brand-red"
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Défauts critiques</Label>
              <Input type="number" min={0} value={criticalDefects} onChange={(e) => setCriticalDefects(Number(e.target.value))} />
            </div>
            <div>
              <Label>Défauts majeurs</Label>
              <Input type="number" min={0} value={majorDefects} onChange={(e) => setMajorDefects(Number(e.target.value))} />
            </div>
            <div>
              <Label>Défauts mineurs</Label>
              <Input type="number" min={0} value={minorDefects} onChange={(e) => setMinorDefects(Number(e.target.value))} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>Décision finale *</Label>
              <Select
                value={decision}
                onChange={(e) => setDecision(e.target.value as 'ACCEPTED' | 'REWORK' | 'REJECTED')}
              >
                <option value="ACCEPTED">ACCEPTÉ (Conforme)</option>
                <option value="REWORK">REPRISE (Rework atelier)</option>
                <option value="REJECTED">REJETÉ (Non conforme)</option>
              </Select>
            </div>
            <div>
              <Label>Photo défaut / contrôle (compressée)</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>

          <div>
            <Label>Rapport de non-conformité</Label>
            <Textarea
              value={nonConformityReport}
              onChange={(e) => setNonConformityReport(e.target.value)}
              placeholder="Décrivez les défauts constatés..."
            />
          </div>

          <div>
            <Label>Action corrective demandée</Label>
            <Textarea
              value={correctiveAction}
              onChange={(e) => setCorrectiveAction(e.target.value)}
              placeholder="Ex: Reprise des coutures et vérification gabarit broderie..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Enregistrement...' : 'Valider le contrôle'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
