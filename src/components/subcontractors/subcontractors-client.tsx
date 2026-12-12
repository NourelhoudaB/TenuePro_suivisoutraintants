'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Plus, MessageCircle, Eye, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { DataTable } from '@/components/ui/data-table';
import { buildWhatsAppLink, TUNISIAN_GOVERNORATES, SPECIALTIES } from '@/lib/utils';

export interface SubcontractorRow {
  id: string;
  code: string;
  companyName: string;
  specialties: string[];
  governorate: string;
  contactName: string;
  contactPhone: string;
  whatsappPhone: string | null;
  machinesCount: number;
  workersCount: number;
  dailyCapacityPieces: number;
  status: 'ACTIVE' | 'SUSPENDED' | 'BLACKLISTED';
  score: number;
  _count: { orders: number; documents: number };
}

export function SubcontractorsClient({
  initialData,
  canEdit,
}: {
  initialData: SubcontractorRow[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [govFilter, setGovFilter] = React.useState('ALL');
  const [specFilter, setSpecFilter] = React.useState('ALL');
  const [modalOpen, setModalOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [form, setForm] = React.useState({
    companyName: '',
    contactName: '',
    contactPhone: '',
    whatsappPhone: '',
    contactEmail: '',
    governorate: 'Tunis',
    address: '',
    matriculeFiscal: '',
    rne: '',
    rib: '',
    bankName: '',
    machinesCount: 10,
    workersCount: 15,
    dailyCapacityPieces: 100,
    specialties: ['Confection'] as string[],
    notes: '',
  });

  const filtered = React.useMemo(() => {
    return initialData.filter((sc) => {
      if (statusFilter !== 'ALL' && sc.status !== statusFilter) return false;
      if (govFilter !== 'ALL' && sc.governorate !== govFilter) return false;
      if (specFilter !== 'ALL' && !sc.specialties.includes(specFilter)) return false;
      return true;
    });
  }, [initialData, statusFilter, govFilter, specFilter]);

  const toggleSpecialty = (spec: string) => {
    setForm((prev) => ({
      ...prev,
      specialties: prev.specialties.includes(spec)
        ? prev.specialties.filter((s) => s !== spec)
        : [...prev.specialties, spec],
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.specialties.length === 0) {
      toast.error('Sélectionnez au moins une spécialité');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/subcontractors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erreur lors de la création');
        return;
      }
      toast.success(`Sous-traitant ${json.companyName} créé`);
      setModalOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnDef<SubcontractorRow>[] = [
    {
      accessorKey: 'companyName',
      header: 'Atelier / Entreprise',
      cell: ({ row }) => (
        <div>
          <Link
            href={`/subcontractors/${row.original.id}`}
            className="font-semibold text-gray-900 hover:text-brand-red"
          >
            {row.original.companyName}
          </Link>
          <p className="text-xs text-gray-500">
            {row.original.code} • {row.original.contactName}
          </p>
        </div>
      ),
    },
    {
      accessorKey: 'governorate',
      header: 'Gouvernorat',
    },
    {
      accessorKey: 'specialties',
      header: 'Spécialités',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1 max-w-[220px]">
          {row.original.specialties.slice(0, 3).map((s) => (
            <Badge key={s} variant="neutral" className="text-[11px]">
              {s}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      accessorKey: 'dailyCapacityPieces',
      header: 'Capacité/j',
      cell: ({ row }) => (
        <span className="font-medium">
          {row.original.dailyCapacityPieces} pcs/j
        </span>
      ),
    },
    {
      accessorKey: 'score',
      header: 'Score',
      cell: ({ row }) => {
        const s = row.original.score;
        const variant = s >= 85 ? 'success' : s >= 70 ? 'warning' : 'danger';
        return <Badge variant={variant}>{s.toFixed(1)} / 100</Badge>;
      },
    },
    {
      accessorKey: 'status',
      header: 'Statut',
      cell: ({ row }) => {
        const st = row.original.status;
        return (
          <Badge
            variant={
              st === 'ACTIVE' ? 'success' : st === 'SUSPENDED' ? 'warning' : 'danger'
            }
          >
            {st === 'ACTIVE' ? 'Actif' : st === 'SUSPENDED' ? 'Suspendu' : 'Liste noire'}
          </Badge>
        );
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Link href={`/subcontractors/${row.original.id}`}>
            <Button size="sm" variant="outline">
              <Eye className="h-3.5 w-3.5" />
              Fiche
            </Button>
          </Link>
          {(row.original.whatsappPhone || row.original.contactPhone) && (
            <a
              href={buildWhatsAppLink(
                row.original.whatsappPhone || row.original.contactPhone,
                `Bonjour ${row.original.contactName}, ici l'équipe Tenue Pro.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              title="Contacter sur WhatsApp"
            >
              <MessageCircle className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Building2 className="h-6 w-6 text-brand-red" />
            Sous-traitants
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Ateliers de confection, broderie, sérigraphie et finition partenaires en Tunisie
          </p>
        </div>
        {canEdit && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Nouveau sous-traitant
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-lg border border-gray-200 bg-gray-50/60 p-4">
        <div>
          <Label htmlFor="filter-status">Statut</Label>
          <Select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">Tous les statuts</option>
            <option value="ACTIVE">Actif</option>
            <option value="SUSPENDED">Suspendu</option>
            <option value="BLACKLISTED">Liste noire</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="filter-gov">Gouvernorat</Label>
          <Select
            id="filter-gov"
            value={govFilter}
            onChange={(e) => setGovFilter(e.target.value)}
          >
            <option value="ALL">Tous les gouvernorats</option>
            {TUNISIAN_GOVERNORATES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="filter-spec">Spécialité</Label>
          <Select
            id="filter-spec"
            value={specFilter}
            onChange={(e) => setSpecFilter(e.target.value)}
          >
            <option value="ALL">Toutes les spécialités</option>
            {SPECIALTIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        searchPlaceholder="Rechercher un atelier, code, contact..."
        exportFilename="tenuepro-sous-traitants.csv"
        exportHeaders={['Code', 'Entreprise', 'Gouvernorat', 'Spécialités', 'Contact', 'Téléphone', 'Capacité/j', 'Score', 'Statut']}
        exportRowMapper={(r) => [
          r.code,
          r.companyName,
          r.governorate,
          r.specialties.join(', '),
          r.contactName,
          r.contactPhone,
          r.dailyCapacityPieces,
          r.score,
          r.status,
        ]}
      />

      {/* Create Subcontractor Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Ajouter un sous-traitant"
        description="Enregistrez un nouvel atelier partenaire dans la base Tenue Pro."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="sc-name">Raison sociale *</Label>
              <Input
                id="sc-name"
                required
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                placeholder="Ex: Atelier Sahel Confection"
              />
            </div>
            <div>
              <Label htmlFor="sc-gov">Gouvernorat *</Label>
              <Select
                id="sc-gov"
                value={form.governorate}
                onChange={(e) => setForm({ ...form, governorate: e.target.value })}
              >
                {TUNISIAN_GOVERNORATES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="sc-contact">Contact principal *</Label>
              <Input
                id="sc-contact"
                required
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="sc-phone">Téléphone *</Label>
              <Input
                id="sc-phone"
                required
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                placeholder="+216 XX XXX XXX"
              />
            </div>
            <div>
              <Label htmlFor="sc-wa">WhatsApp (format 216...)</Label>
              <Input
                id="sc-wa"
                value={form.whatsappPhone}
                onChange={(e) => setForm({ ...form, whatsappPhone: e.target.value })}
                placeholder="21698000000"
              />
            </div>
            <div>
              <Label htmlFor="sc-email">Email</Label>
              <Input
                id="sc-email"
                type="email"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="sc-mf">Matricule Fiscal</Label>
              <Input
                id="sc-mf"
                value={form.matriculeFiscal}
                onChange={(e) => setForm({ ...form, matriculeFiscal: e.target.value })}
                placeholder="1234567/A/M/000"
              />
            </div>
            <div>
              <Label htmlFor="sc-rne">N° RNE</Label>
              <Input
                id="sc-rne"
                value={form.rne}
                onChange={(e) => setForm({ ...form, rne: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="sc-rib">RIB</Label>
              <Input
                id="sc-rib"
                value={form.rib}
                onChange={(e) => setForm({ ...form, rib: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="sc-bank">Banque</Label>
              <Input
                id="sc-bank"
                value={form.bankName}
                onChange={(e) => setForm({ ...form, bankName: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label htmlFor="sc-machines">Machines</Label>
              <Input
                id="sc-machines"
                type="number"
                min={0}
                value={form.machinesCount}
                onChange={(e) => setForm({ ...form, machinesCount: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label htmlFor="sc-workers">Ouvriers</Label>
              <Input
                id="sc-workers"
                type="number"
                min={0}
                value={form.workersCount}
                onChange={(e) => setForm({ ...form, workersCount: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label htmlFor="sc-cap">Pièces / jour</Label>
              <Input
                id="sc-cap"
                type="number"
                min={1}
                value={form.dailyCapacityPieces}
                onChange={(e) => setForm({ ...form, dailyCapacityPieces: Number(e.target.value) })}
              />
            </div>
          </div>

          <div>
            <Label>Spécialités *</Label>
            <div className="flex flex-wrap gap-2 mt-1">
              {SPECIALTIES.map((spec) => {
                const selected = form.specialties.includes(spec);
                return (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => toggleSpecialty(spec)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-brand-red bg-brand-red text-white'
                        : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {spec}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label htmlFor="sc-address">Adresse</Label>
            <Input
              id="sc-address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="sc-notes">Notes internes</Label>
            <Textarea
              id="sc-notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Enregistrement...' : 'Créer le sous-traitant'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
