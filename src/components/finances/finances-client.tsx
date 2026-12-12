'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Banknote, Plus, CreditCard, AlertCircle, FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { DataTable } from '@/components/ui/data-table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency, formatDate } from '@/lib/utils';

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  taxAmount: number;
  deductionsTotal: number;
  totalAmount: number;
  paidAmount: number;
  status: string;
  subcontractor: { id: string; companyName: string; code: string };
  order: { orderNumber: string } | null;
}

interface PaymentRow {
  id: string;
  amount: number;
  paymentDate: string;
  method: string;
  reference: string | null;
  invoice: { invoiceNumber: string };
  subcontractor: { companyName: string };
}

interface DeductionRow {
  id: string;
  reason: string;
  amount: number;
  description: string;
  createdAt: string;
  subcontractor: { companyName: string };
  invoice: { invoiceNumber: string } | null;
}

interface PriceListRow {
  id: string;
  operation: string;
  unitPrice: number;
  currency: string;
  subcontractor: { companyName: string };
  productModel: { name: string; code: string } | null;
}

interface AccountStatementRow {
  subcontractorId: string;
  code: string;
  companyName: string;
  totalInvoiced: number;
  totalPaid: number;
  totalDeductions: number;
  balanceDue: number;
}

export function FinancesClient({
  invoices,
  payments,
  deductions,
  priceLists,
  statements,
  subcontractors,
  orders,
  models,
  canEdit,
}: {
  invoices: InvoiceRow[];
  payments: PaymentRow[];
  deductions: DeductionRow[];
  priceLists: PriceListRow[];
  statements: AccountStatementRow[];
  subcontractors: { id: string; companyName: string }[];
  orders: { id: string; orderNumber: string; subcontractorId: string; totalAmount: number }[];
  models: { id: string; code: string; name: string }[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState<'invoices' | 'payments' | 'deductions' | 'pricelists' | 'statements'>('invoices');
  const [invModal, setInvModal] = React.useState(false);
  const [payModal, setPayModal] = React.useState<InvoiceRow | null>(null);
  const [dedModal, setDedModal] = React.useState(false);
  const [priceModal, setPriceModal] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [invForm, setInvForm] = React.useState({
    subcontractorId: subcontractors[0]?.id || '',
    orderId: '',
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    subtotal: 1500,
    taxRate: 19,
    deductionsTotal: 0,
    notes: '',
  });

  const [payForm, setPayForm] = React.useState({
    amount: 0,
    method: 'VIREMENT',
    reference: '',
    paymentDate: new Date().toISOString().slice(0, 10),
  });

  const [dedForm, setDedForm] = React.useState({
    subcontractorId: subcontractors[0]?.id || '',
    invoiceId: '',
    reason: 'DEFECTS',
    amount: 100,
    description: '',
  });

  const [priceForm, setPriceForm] = React.useState({
    subcontractorId: subcontractors[0]?.id || '',
    productModelId: models[0]?.id || '',
    operation: 'Confection complète',
    unitPrice: 14.5,
  });

  const openPayModal = (inv: InvoiceRow) => {
    setPayForm({
      amount: Math.max(0, Math.round((inv.totalAmount - inv.paidAmount) * 100) / 100),
      method: 'VIREMENT',
      reference: '',
      paymentDate: new Date().toISOString().slice(0, 10),
    });
    setPayModal(inv);
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/finances/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invForm),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erreur création facture');
        return;
      }
      toast.success(`Facture ${json.invoiceNumber} enregistrée`);
      setInvModal(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModal) return;
    setSaving(true);
    try {
      const res = await fetch('/api/finances/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceId: payModal.id, ...payForm }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erreur paiement');
        return;
      }
      toast.success('Paiement enregistré');
      setPayModal(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateDeduction = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/finances/deductions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dedForm),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erreur déduction');
        return;
      }
      toast.success('Déduction appliquée');
      setDedModal(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleCreatePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/finances/pricelists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(priceForm),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erreur tarif');
        return;
      }
      toast.success('Tarif enregistré');
      setPriceModal(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const invoiceCols: ColumnDef<InvoiceRow>[] = [
    { accessorKey: 'invoiceNumber', header: 'N° Facture' },
    {
      accessorKey: 'subcontractor.companyName',
      header: 'Sous-traitant',
      cell: ({ row }) => row.original.subcontractor.companyName,
    },
    {
      accessorKey: 'order.orderNumber',
      header: 'Commande',
      cell: ({ row }) => row.original.order?.orderNumber || '—',
    },
    {
      accessorKey: 'dueDate',
      header: 'Échéance',
      cell: ({ row }) => formatDate(row.original.dueDate),
    },
    {
      accessorKey: 'totalAmount',
      header: 'Net TTC',
      cell: ({ row }) => <strong>{formatCurrency(row.original.totalAmount)}</strong>,
    },
    {
      accessorKey: 'paidAmount',
      header: 'Payé',
      cell: ({ row }) => formatCurrency(row.original.paidAmount),
    },
    {
      accessorKey: 'status',
      header: 'Statut',
      cell: ({ row }) => {
        const s = row.original.status;
        return (
          <Badge variant={s === 'PAID' ? 'success' : s === 'DISPUTED' ? 'danger' : 'warning'}>
            {s}
          </Badge>
        );
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) =>
        canEdit && row.original.status !== 'PAID' ? (
          <Button size="sm" variant="outline" onClick={() => openPayModal(row.original)}>
            <CreditCard className="h-3.5 w-3.5" /> Payer
          </Button>
        ) : null,
    },
  ];

  const paymentCols: ColumnDef<PaymentRow>[] = [
    {
      accessorKey: 'paymentDate',
      header: 'Date',
      cell: ({ row }) => formatDate(row.original.paymentDate),
    },
    {
      accessorKey: 'invoice.invoiceNumber',
      header: 'Facture',
      cell: ({ row }) => row.original.invoice.invoiceNumber,
    },
    {
      accessorKey: 'subcontractor.companyName',
      header: 'Sous-traitant',
      cell: ({ row }) => row.original.subcontractor.companyName,
    },
    { accessorKey: 'method', header: 'Mode' },
    {
      accessorKey: 'reference',
      header: 'Référence',
      cell: ({ row }) => row.original.reference || '—',
    },
    {
      accessorKey: 'amount',
      header: 'Montant',
      cell: ({ row }) => <strong className="text-emerald-700">{formatCurrency(row.original.amount)}</strong>,
    },
  ];

  const deductionCols: ColumnDef<DeductionRow>[] = [
    {
      accessorKey: 'createdAt',
      header: 'Date',
      cell: ({ row }) => formatDate(row.original.createdAt),
    },
    {
      accessorKey: 'subcontractor.companyName',
      header: 'Sous-traitant',
      cell: ({ row }) => row.original.subcontractor.companyName,
    },
    { accessorKey: 'reason', header: 'Motif' },
    { accessorKey: 'description', header: 'Description' },
    {
      accessorKey: 'amount',
      header: 'Montant',
      cell: ({ row }) => <strong className="text-brand-red">-{formatCurrency(row.original.amount)}</strong>,
    },
  ];

  const priceCols: ColumnDef<PriceListRow>[] = [
    {
      accessorKey: 'subcontractor.companyName',
      header: 'Sous-traitant',
      cell: ({ row }) => row.original.subcontractor.companyName,
    },
    {
      accessorKey: 'productModel.name',
      header: 'Modèle',
      cell: ({ row }) => row.original.productModel?.name || 'Général',
    },
    { accessorKey: 'operation', header: 'Opération' },
    {
      accessorKey: 'unitPrice',
      header: 'Prix unitaire HT',
      cell: ({ row }) => <strong>{formatCurrency(row.original.unitPrice, row.original.currency)}</strong>,
    },
  ];

  const statementCols: ColumnDef<AccountStatementRow>[] = [
    { accessorKey: 'code', header: 'Code' },
    { accessorKey: 'companyName', header: 'Sous-traitant' },
    {
      accessorKey: 'totalInvoiced',
      header: 'Total facturé',
      cell: ({ row }) => formatCurrency(row.original.totalInvoiced),
    },
    {
      accessorKey: 'totalDeductions',
      header: 'Déductions',
      cell: ({ row }) => formatCurrency(row.original.totalDeductions),
    },
    {
      accessorKey: 'totalPaid',
      header: 'Total payé',
      cell: ({ row }) => formatCurrency(row.original.totalPaid),
    },
    {
      accessorKey: 'balanceDue',
      header: 'Solde restant dû',
      cell: ({ row }) => (
        <Badge variant={row.original.balanceDue > 0 ? 'warning' : 'success'}>
          {formatCurrency(row.original.balanceDue)}
        </Badge>
      ),
    },
  ];

  const totalDue = statements.reduce((s, x) => s + x.balanceDue, 0);
  const totalPaidSum = payments.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Banknote className="h-6 w-6 text-brand-red" />
            Finances &amp; Règlements
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Factures ateliers, paiements, déductions qualité/matière, grilles tarifaires et relevés de compte
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setPriceModal(true)}>
              <Plus className="h-4 w-4" /> Tarif
            </Button>
            <Button variant="outline" size="sm" onClick={() => setDedModal(true)}>
              <AlertCircle className="h-4 w-4" /> Déduction
            </Button>
            <Button size="sm" onClick={() => setInvModal(true)}>
              <Plus className="h-4 w-4" /> Nouvelle facture
            </Button>
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-gray-500">Solde global restant dû</p>
            <p className="mt-1 text-2xl font-bold text-brand-red">{formatCurrency(totalDue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-gray-500">Total payé (historique)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{formatCurrency(totalPaidSum)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-gray-500">Déductions enregistrées</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {formatCurrency(deductions.reduce((s, d) => s + d.amount, 0))}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-gray-200">
        {[
          { id: 'invoices', label: `Factures (${invoices.length})` },
          { id: 'payments', label: `Paiements (${payments.length})` },
          { id: 'deductions', label: `Déductions (${deductions.length})` },
          { id: 'pricelists', label: `Grilles tarifaires (${priceLists.length})` },
          { id: 'statements', label: 'Relevés de compte' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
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

      {tab === 'invoices' && (
        <DataTable
          columns={invoiceCols}
          data={invoices}
          searchPlaceholder="Rechercher une facture..."
          exportFilename="tenuepro-factures.csv"
          exportHeaders={['N° Facture', 'Sous-traitant', 'Commande', 'Échéance', 'HT', 'TVA', 'Déductions', 'Net TTC', 'Payé', 'Statut']}
          exportRowMapper={(r) => [r.invoiceNumber, r.subcontractor.companyName, r.order?.orderNumber || '', formatDate(r.dueDate), r.subtotal, r.taxAmount, r.deductionsTotal, r.totalAmount, r.paidAmount, r.status]}
        />
      )}

      {tab === 'payments' && (
        <DataTable
          columns={paymentCols}
          data={payments}
          searchPlaceholder="Rechercher un paiement..."
          exportFilename="tenuepro-paiements.csv"
          exportHeaders={['Date', 'Facture', 'Sous-traitant', 'Mode', 'Référence', 'Montant']}
          exportRowMapper={(r) => [formatDate(r.paymentDate), r.invoice.invoiceNumber, r.subcontractor.companyName, r.method, r.reference || '', r.amount]}
        />
      )}

      {tab === 'deductions' && (
        <DataTable
          columns={deductionCols}
          data={deductions}
          searchPlaceholder="Rechercher une déduction..."
          exportFilename="tenuepro-deductions.csv"
          exportHeaders={['Date', 'Sous-traitant', 'Motif', 'Description', 'Montant']}
          exportRowMapper={(r) => [formatDate(r.createdAt), r.subcontractor.companyName, r.reason, r.description, r.amount]}
        />
      )}

      {tab === 'pricelists' && (
        <DataTable
          columns={priceCols}
          data={priceLists}
          searchPlaceholder="Rechercher un tarif..."
          exportFilename="tenuepro-tarifs.csv"
          exportHeaders={['Sous-traitant', 'Modèle', 'Opération', 'Prix Unitaire HT']}
          exportRowMapper={(r) => [r.subcontractor.companyName, r.productModel?.name || 'Général', r.operation, r.unitPrice]}
        />
      )}

      {tab === 'statements' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-brand-red" />
              Relevé de compte par sous-traitant
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={statementCols}
              data={statements}
              searchPlaceholder="Rechercher un atelier..."
              exportFilename="tenuepro-releves-compte.csv"
              exportHeaders={['Code', 'Sous-traitant', 'Total Facturé', 'Déductions', 'Total Payé', 'Solde Dû']}
              exportRowMapper={(r) => [r.code, r.companyName, r.totalInvoiced, r.totalDeductions, r.totalPaid, r.balanceDue]}
            />
          </CardContent>
        </Card>
      )}

      {/* Invoice Modal */}
      <Modal open={invModal} onClose={() => setInvModal(false)} title="Enregistrer une facture sous-traitant">
        <form onSubmit={handleCreateInvoice} className="space-y-3">
          <div>
            <Label>Sous-traitant *</Label>
            <Select value={invForm.subcontractorId} onChange={(e) => setInvForm({ ...invForm, subcontractorId: e.target.value })}>
              {subcontractors.map((s) => (
                <option key={s.id} value={s.id}>{s.companyName}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Commande associée (optionnel)</Label>
            <Select
              value={invForm.orderId}
              onChange={(e) => {
                const ord = orders.find((o) => o.id === e.target.value);
                setInvForm({
                  ...invForm,
                  orderId: e.target.value,
                  subtotal: ord ? ord.totalAmount : invForm.subtotal,
                });
              }}
            >
              <option value="">— Sans commande —</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>{o.orderNumber} ({formatCurrency(o.totalAmount)})</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Montant HT *</Label>
              <Input type="number" step="0.01" required value={invForm.subtotal} onChange={(e) => setInvForm({ ...invForm, subtotal: Number(e.target.value) })} />
            </div>
            <div>
              <Label>TVA (%)</Label>
              <Input type="number" step="1" value={invForm.taxRate} onChange={(e) => setInvForm({ ...invForm, taxRate: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Déductions (TND)</Label>
              <Input type="number" step="0.01" value={invForm.deductionsTotal} onChange={(e) => setInvForm({ ...invForm, deductionsTotal: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <Label>Date d’échéance *</Label>
            <Input type="date" required value={invForm.dueDate} onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setInvModal(false)}>Annuler</Button>
            <Button type="submit" disabled={saving}>Créer facture</Button>
          </div>
        </form>
      </Modal>

      {/* Payment Modal */}
      <Modal
        open={payModal !== null}
        onClose={() => setPayModal(null)}
        title={`Enregistrer un paiement — ${payModal?.invoiceNumber || ''}`}
      >
        <form onSubmit={handleRecordPayment} className="space-y-3">
          <div>
            <Label>Montant payé (TND) *</Label>
            <Input type="number" step="0.01" min="0.1" required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Mode de règlement</Label>
              <Select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}>
                <option value="VIREMENT">Virement bancaire</option>
                <option value="CHEQUE">Chèque</option>
                <option value="TRAITE">Traite</option>
                <option value="ESPECES">Espèces</option>
              </Select>
            </div>
            <div>
              <Label>Date paiement</Label>
              <Input type="date" value={payForm.paymentDate} onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })} />
            </div>
          </div>
          <div>
            <Label>Référence (N° virement / chèque)</Label>
            <Input value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPayModal(null)}>Annuler</Button>
            <Button type="submit" disabled={saving}>Valider paiement</Button>
          </div>
        </form>
      </Modal>

      {/* Deduction Modal */}
      <Modal open={dedModal} onClose={() => setDedModal(false)} title="Appliquer une déduction">
        <form onSubmit={handleCreateDeduction} className="space-y-3">
          <div>
            <Label>Sous-traitant *</Label>
            <Select value={dedForm.subcontractorId} onChange={(e) => setDedForm({ ...dedForm, subcontractorId: e.target.value })}>
              {subcontractors.map((s) => (
                <option key={s.id} value={s.id}>{s.companyName}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Motif</Label>
              <Select value={dedForm.reason} onChange={(e) => setDedForm({ ...dedForm, reason: e.target.value })}>
                <option value="DEFECTS">Défauts qualité</option>
                <option value="LOST_MATERIAL">Matière perdue</option>
                <option value="DELAY">Pénalité de retard</option>
                <option value="OTHER">Autre</option>
              </Select>
            </div>
            <div>
              <Label>Montant (TND) *</Label>
              <Input type="number" step="0.01" min="1" required value={dedForm.amount} onChange={(e) => setDedForm({ ...dedForm, amount: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <Label>Facture concernée (optionnel)</Label>
            <Select value={dedForm.invoiceId} onChange={(e) => setDedForm({ ...dedForm, invoiceId: e.target.value })}>
              <option value="">— Aucune —</option>
              {invoices.map((i) => (
                <option key={i.id} value={i.id}>{i.invoiceNumber} — {i.subcontractor.companyName}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Justification *</Label>
            <Textarea required value={dedForm.description} onChange={(e) => setDedForm({ ...dedForm, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDedModal(false)}>Annuler</Button>
            <Button type="submit" disabled={saving}>Appliquer</Button>
          </div>
        </form>
      </Modal>

      {/* Price List Modal */}
      <Modal open={priceModal} onClose={() => setPriceModal(false)} title="Ajouter un tarif sous-traitant">
        <form onSubmit={handleCreatePrice} className="space-y-3">
          <div>
            <Label>Sous-traitant *</Label>
            <Select value={priceForm.subcontractorId} onChange={(e) => setPriceForm({ ...priceForm, subcontractorId: e.target.value })}>
              {subcontractors.map((s) => (
                <option key={s.id} value={s.id}>{s.companyName}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Modèle produit</Label>
            <Select value={priceForm.productModelId} onChange={(e) => setPriceForm({ ...priceForm, productModelId: e.target.value })}>
              <option value="">Tarif général</option>
              {models.map((m) => (
                <option key={m.id} value={m.id}>{m.code} — {m.name}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Opération *</Label>
              <Input required value={priceForm.operation} onChange={(e) => setPriceForm({ ...priceForm, operation: e.target.value })} />
            </div>
            <div>
              <Label>Prix unitaire HT (TND) *</Label>
              <Input type="number" step="0.01" min="0.1" required value={priceForm.unitPrice} onChange={(e) => setPriceForm({ ...priceForm, unitPrice: Number(e.target.value) })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPriceModal(false)}>Annuler</Button>
            <Button type="submit" disabled={saving}>Enregistrer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
