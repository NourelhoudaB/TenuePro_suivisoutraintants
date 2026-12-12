'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  FileText,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { buildWhatsAppLink, formatCurrency, formatDate } from '@/lib/utils';
import { ORDER_STATUS_LABELS_FR, ORDER_STATUS_BADGE_VARIANT } from '@/lib/order-state-machine';
import type { OrderStatus } from '@prisma/client';

interface SubcontractorDetail {
  id: string;
  code: string;
  companyName: string;
  specialties: string[];
  matriculeFiscal: string | null;
  rne: string | null;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  whatsappPhone: string | null;
  address: string | null;
  governorate: string;
  rib: string | null;
  bankName: string | null;
  machinesCount: number;
  workersCount: number;
  dailyCapacityPieces: number;
  status: 'ACTIVE' | 'SUSPENDED' | 'BLACKLISTED';
  score: number;
  qualityScore: number;
  deliveryScore: number;
  onboardingChecklist: Record<string, boolean> | null;
  notes: string | null;
  documents: {
    id: string;
    type: string;
    title: string;
    filePath: string;
    expiryDate: string | null;
    verified: boolean;
  }[];
  orders: {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    totalQuantity: number;
    totalAmount: number;
    deadline: string;
    productModel: { name: string };
  }[];
  inspections: {
    id: string;
    inspectionNumber: string;
    decision: string;
    majorDefects: number;
    minorDefects: number;
    inspectedAt: string;
    order: { orderNumber: string };
  }[];
  invoices: {
    id: string;
    invoiceNumber: string;
    totalAmount: number;
    paidAmount: number;
    status: string;
    dueDate: string;
  }[];
}

const CHECKLIST_LABELS: Record<string, string> = {
  rneVerified: 'Extrait RNE vérifié',
  patenteVerified: 'Patente & Matricule fiscal vérifiés',
  cnssVerified: 'Attestation CNSS à jour',
  ribVerified: 'RIB bancaire validé',
  contractSigned: 'Contrat cadre de sous-traitance signé',
  sampleApproved: 'Échantillon test approuvé par la qualité',
};

export function SubcontractorDetailClient({
  subcontractor,
  canEdit,
}: {
  subcontractor: SubcontractorDetail;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState<
    'infos' | 'documents' | 'capacite' | 'commandes' | 'performance' | 'paiements' | 'notes'
  >('infos');
  const [statusDialog, setStatusDialog] = React.useState<'ACTIVE' | 'SUSPENDED' | 'BLACKLISTED' | null>(null);
  const [docModal, setDocModal] = React.useState(false);
  const [notes, setNotes] = React.useState(subcontractor.notes || '');
  const [checklist, setChecklist] = React.useState<Record<string, boolean>>(
    subcontractor.onboardingChecklist || {}
  );
  const [saving, setSaving] = React.useState(false);
  const [docForm, setDocForm] = React.useState({
    type: 'CNSS',
    title: '',
    expiryDate: '',
    file: null as File | null,
  });

  const updateStatus = async () => {
    if (!statusDialog) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/subcontractors/${subcontractor.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: statusDialog }),
      });
      if (!res.ok) throw new Error();
      toast.success(`Statut mis à jour : ${statusDialog}`);
      setStatusDialog(null);
      router.refresh();
    } catch {
      toast.error('Impossible de modifier le statut');
    } finally {
      setSaving(false);
    }
  };

  const toggleChecklistItem = async (key: string) => {
    if (!canEdit) return;
    const next = { ...checklist, [key]: !checklist[key] };
    setChecklist(next);
    await fetch(`/api/subcontractors/${subcontractor.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ onboardingChecklist: next }),
    });
    toast.success('Checklist mise à jour');
  };

  const saveNotes = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/subcontractors/${subcontractor.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      });
      if (!res.ok) throw new Error();
      toast.success('Notes enregistrées');
      router.refresh();
    } catch {
      toast.error('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let filePath = `subcontractors/${subcontractor.code.toLowerCase()}/${Date.now()}.pdf`;
      let mimeType = 'application/pdf';
      let fileSize: number | undefined;

      if (docForm.file) {
        const fd = new FormData();
        fd.append('file', docForm.file);
        fd.append('bucket', 'subcontractor-documents');
        fd.append('prefix', subcontractor.code.toLowerCase());
        const upRes = await fetch('/api/files/upload', { method: 'POST', body: fd });
        const upJson = await upRes.json();
        if (!upRes.ok) {
          toast.error(upJson.error || 'Erreur upload fichier (vérifiez Supabase Storage)');
          setSaving(false);
          return;
        }
        filePath = upJson.path;
        mimeType = upJson.mimeType;
        fileSize = upJson.size;
      }

      const res = await fetch(`/api/subcontractors/${subcontractor.id}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: docForm.type,
          title: docForm.title,
          filePath,
          mimeType,
          fileSize,
          expiryDate: docForm.expiryDate || null,
          verified: true,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success('Document ajouté');
      setDocModal(false);
      setDocForm({ type: 'CNSS', title: '', expiryDate: '', file: null });
      router.refresh();
    } catch {
      toast.error('Erreur lors de l’ajout du document');
    } finally {
      setSaving(false);
    }
  };

  const openSignedDoc = async (path: string) => {
    const res = await fetch(
      `/api/files/signed-url?bucket=subcontractor-documents&path=${encodeURIComponent(path)}`
    );
    const json = await res.json();
    if (res.ok && json.signedUrl) {
      window.open(json.signedUrl, '_blank', 'noopener,noreferrer');
    } else {
      toast.error(json.error || 'Fichier non disponible sur Supabase Storage');
    }
  };

  const tabs = [
    { id: 'infos', label: 'Infos & Onboarding' },
    { id: 'documents', label: `Documents (${subcontractor.documents.length})` },
    { id: 'capacite', label: 'Capacité' },
    { id: 'commandes', label: `Commandes (${subcontractor.orders.length})` },
    { id: 'performance', label: 'Performance' },
    { id: 'paiements', label: `Paiements (${subcontractor.invoices.length})` },
    { id: 'notes', label: 'Notes' },
  ] as const;

  const now = Date.now();
  const in30Days = now + 30 * 86400000;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/subcontractors"
            className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-brand-red mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Retour aux sous-traitants
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{subcontractor.companyName}</h1>
            <Badge
              variant={
                subcontractor.status === 'ACTIVE'
                  ? 'success'
                  : subcontractor.status === 'SUSPENDED'
                    ? 'warning'
                    : 'danger'
              }
            >
              {subcontractor.status === 'ACTIVE'
                ? 'Actif'
                : subcontractor.status === 'SUSPENDED'
                  ? 'Suspendu'
                  : 'Liste noire'}
            </Badge>
            <Badge variant={subcontractor.score >= 85 ? 'success' : subcontractor.score >= 70 ? 'warning' : 'danger'}>
              Score {subcontractor.score.toFixed(1)}/100
            </Badge>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {subcontractor.code} • {subcontractor.governorate} • Contact : {subcontractor.contactName} ({subcontractor.contactPhone})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={buildWhatsAppLink(
              subcontractor.whatsappPhone || subcontractor.contactPhone,
              `Bonjour ${subcontractor.contactName}, ici Tenue Pro.`
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="outline" size="sm">
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              WhatsApp
            </Button>
          </a>
          {canEdit && subcontractor.status !== 'ACTIVE' && (
            <Button size="sm" variant="secondary" onClick={() => setStatusDialog('ACTIVE')}>
              <PlayCircle className="h-4 w-4" /> Réactiver
            </Button>
          )}
          {canEdit && subcontractor.status === 'ACTIVE' && (
            <Button size="sm" variant="outline" onClick={() => setStatusDialog('SUSPENDED')}>
              <PauseCircle className="h-4 w-4 text-amber-600" /> Suspendre
            </Button>
          )}
          {canEdit && subcontractor.status !== 'BLACKLISTED' && (
            <Button size="sm" variant="destructive" onClick={() => setStatusDialog('BLACKLISTED')}>
              <Ban className="h-4 w-4" /> Liste noire
            </Button>
          )}
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex gap-1 overflow-x-auto border-b border-gray-200 pb-px">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              tab === t.id
                ? 'border-brand-red text-brand-red font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'infos' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Coordonnées & Fiscalité</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p><span className="text-gray-500">Matricule Fiscal :</span> <strong>{subcontractor.matriculeFiscal || '—'}</strong></p>
              <p><span className="text-gray-500">N° RNE :</span> <strong>{subcontractor.rne || '—'}</strong></p>
              <p><span className="text-gray-500">Adresse :</span> {subcontractor.address || '—'}, {subcontractor.governorate}</p>
              <p><span className="text-gray-500">Email :</span> {subcontractor.contactEmail || '—'}</p>
              <p><span className="text-gray-500">Banque / RIB :</span> {subcontractor.bankName || '—'} — <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">{subcontractor.rib || '—'}</code></p>
              <div className="pt-2 flex flex-wrap gap-1.5">
                {subcontractor.specialties.map((s) => (
                  <Badge key={s} variant="default">{s}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Checklist d’intégration (Onboarding)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {Object.entries(CHECKLIST_LABELS).map(([key, label]) => {
                const checked = Boolean(checklist[key]);
                return (
                  <label
                    key={key}
                    className="flex items-center gap-3 rounded-md border border-gray-200 px-3 py-2 text-sm cursor-pointer hover:bg-gray-50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!canEdit}
                      onChange={() => toggleChecklistItem(key)}
                      className="h-4 w-4 accent-brand-red"
                    />
                    <span className={checked ? 'text-gray-900 font-medium' : 'text-gray-500'}>
                      {label}
                    </span>
                    {checked && <CheckCircle2 className="ms-auto h-4 w-4 text-emerald-600" />}
                  </label>
                );
              })}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'documents' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Documents légaux & conformité</CardTitle>
            {canEdit && (
              <Button size="sm" onClick={() => setDocModal(true)}>
                <Upload className="h-4 w-4" /> Ajouter un document
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {subcontractor.documents.length === 0 ? (
              <p className="text-sm text-gray-500">Aucun document enregistré.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {subcontractor.documents.map((doc) => {
                  const expMs = doc.expiryDate ? new Date(doc.expiryDate).getTime() : null;
                  const isExpired = expMs !== null && expMs < now;
                  const isExpiring = expMs !== null && !isExpired && expMs <= in30Days;
                  return (
                    <div key={doc.id} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-brand-red" />
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{doc.title}</p>
                          <p className="text-xs text-gray-500">
                            Type : {doc.type} • Expiration : {formatDate(doc.expiryDate)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isExpired && <Badge variant="danger">Expiré</Badge>}
                        {isExpiring && <Badge variant="warning">Expire bientôt</Badge>}
                        {!isExpired && !isExpiring && <Badge variant="success">Valide</Badge>}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openSignedDoc(doc.filePath)}
                        >
                          Ouvrir
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'capacite' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-xs uppercase text-gray-500">Machines</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{subcontractor.machinesCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-xs uppercase text-gray-500">Effectif ouvriers</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{subcontractor.workersCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-xs uppercase text-gray-500">Capacité journalière</p>
              <p className="mt-2 text-3xl font-bold text-brand-red">
                {subcontractor.dailyCapacityPieces} pcs/j
              </p>
              <p className="text-xs text-gray-500 mt-1">
                ≈ {subcontractor.dailyCapacityPieces * 6} pcs / semaine
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'commandes' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Historique des commandes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-gray-100">
              {subcontractor.orders.map((o) => (
                <Link
                  key={o.id}
                  href={`/orders/${o.id}`}
                  className="flex items-center justify-between py-3 hover:bg-gray-50 px-2 rounded"
                >
                  <div>
                    <p className="text-sm font-semibold">{o.orderNumber} — {o.productModel.name}</p>
                    <p className="text-xs text-gray-500">
                      {o.totalQuantity} pcs • {formatCurrency(o.totalAmount)} • Échéance {formatDate(o.deadline)}
                    </p>
                  </div>
                  <Badge variant={ORDER_STATUS_BADGE_VARIANT[o.status]}>
                    {ORDER_STATUS_LABELS_FR[o.status]}
                  </Badge>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'performance' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-gray-500">Score global</p>
                <p className="text-2xl font-bold text-brand-red mt-1">{subcontractor.score.toFixed(1)} / 100</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-gray-500">Score qualité (55%)</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{subcontractor.qualityScore.toFixed(1)} / 100</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-gray-500">Score délais (45%)</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{subcontractor.deliveryScore.toFixed(1)} / 100</p>
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Contrôles qualité récents</CardTitle>
            </CardHeader>
            <CardContent>
              {subcontractor.inspections.length === 0 ? (
                <p className="text-sm text-gray-500">Aucun contrôle qualité enregistré.</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {subcontractor.inspections.map((i) => (
                    <div key={i.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-semibold">{i.inspectionNumber} ({i.order.orderNumber})</p>
                        <p className="text-xs text-gray-500">
                          {formatDate(i.inspectedAt)} • Majeurs: {i.majorDefects} • Mineurs: {i.minorDefects}
                        </p>
                      </div>
                      <Badge variant={i.decision === 'ACCEPTED' ? 'success' : i.decision === 'REWORK' ? 'warning' : 'danger'}>
                        {i.decision}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'paiements' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Factures & situation financière</CardTitle>
          </CardHeader>
          <CardContent>
            {subcontractor.invoices.length === 0 ? (
              <p className="text-sm text-gray-500">Aucune facture enregistrée.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {subcontractor.invoices.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-semibold">{inv.invoiceNumber}</p>
                      <p className="text-xs text-gray-500">Échéance : {formatDate(inv.dueDate)}</p>
                    </div>
                    <div className="text-end">
                      <p className="font-semibold">
                        {formatCurrency(inv.paidAmount)} / {formatCurrency(inv.totalAmount)}
                      </p>
                      <Badge variant={inv.status === 'PAID' ? 'success' : 'warning'}>{inv.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'notes' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notes internes Tenue Pro</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={!canEdit}
              placeholder="Observations sur la qualité, délais, relation atelier..."
            />
            {canEdit && (
              <Button onClick={saveNotes} disabled={saving}>
                {saving ? 'Enregistrement...' : 'Enregistrer les notes'}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Status Confirmation Dialog */}
      <ConfirmDialog
        open={statusDialog !== null}
        onClose={() => setStatusDialog(null)}
        onConfirm={updateStatus}
        loading={saving}
        destructive={statusDialog === 'BLACKLISTED'}
        title="Confirmer le changement de statut"
        message={`Voulez-vous passer ${subcontractor.companyName} au statut ${statusDialog} ?`}
      />

      {/* Upload Document Modal */}
      <Modal
        open={docModal}
        onClose={() => setDocModal(false)}
        title="Ajouter un document sous-traitant"
      >
        <form onSubmit={handleUploadDocument} className="space-y-4">
          <div>
            <Label>Type de document</Label>
            <Select
              value={docForm.type}
              onChange={(e) => setDocForm({ ...docForm, type: e.target.value })}
            >
              <option value="RNE">RNE</option>
              <option value="PATENTE">Patente</option>
              <option value="CNSS">Attestation CNSS</option>
              <option value="ASSURANCE">Assurance</option>
              <option value="CONTRAT">Contrat cadre</option>
              <option value="RIB">RIB</option>
              <option value="OTHER">Autre</option>
            </Select>
          </div>
          <div>
            <Label>Titre *</Label>
            <Input
              required
              value={docForm.title}
              onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
              placeholder="Ex: Attestation CNSS Q1 2026"
            />
          </div>
          <div>
            <Label>Date d’expiration</Label>
            <Input
              type="date"
              value={docForm.expiryDate}
              onChange={(e) => setDocForm({ ...docForm, expiryDate: e.target.value })}
            />
          </div>
          <div>
            <Label>Fichier (PDF / Image, max 5 Mo)</Label>
            <Input
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              onChange={(e) =>
                setDocForm({ ...docForm, file: e.target.files?.[0] ?? null })
              }
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDocModal(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Envoi...' : 'Enregistrer'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
