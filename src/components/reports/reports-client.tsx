'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { BarChart3, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { formatCurrency } from '@/lib/utils';

interface ScorecardRow {
  code: string;
  companyName: string;
  governorate: string;
  ordersCount: number;
  inspectionsCount: number;
  qualityScore: number;
  deliveryScore: number;
  score: number;
}

interface CostByModelRow {
  code: string;
  name: string;
  category: string;
  totalQty: number;
  totalCost: number;
  avgCostPerPiece: number;
}

interface CostByClientRow {
  reference: string;
  clientName: string;
  ordersCount: number;
  totalQty: number;
  totalSubcontractCost: number;
}

export function ReportsClient({
  scorecards,
  costByModel,
  costByClient,
}: {
  scorecards: ScorecardRow[];
  costByModel: CostByModelRow[];
  costByClient: CostByClientRow[];
}) {
  const scorecardCols: ColumnDef<ScorecardRow>[] = [
    { accessorKey: 'code', header: 'Code' },
    { accessorKey: 'companyName', header: 'Sous-traitant' },
    { accessorKey: 'governorate', header: 'Gouvernorat' },
    { accessorKey: 'ordersCount', header: 'Commandes' },
    {
      accessorKey: 'qualityScore',
      header: 'Qualité',
      cell: ({ row }) => `${row.original.qualityScore.toFixed(1)}/100`,
    },
    {
      accessorKey: 'deliveryScore',
      header: 'Délais',
      cell: ({ row }) => `${row.original.deliveryScore.toFixed(1)}/100`,
    },
    {
      accessorKey: 'score',
      header: 'Score Global',
      cell: ({ row }) => (
        <Badge variant={row.original.score >= 85 ? 'success' : row.original.score >= 70 ? 'warning' : 'danger'}>
          {row.original.score.toFixed(1)} / 100
        </Badge>
      ),
    },
  ];

  const modelCols: ColumnDef<CostByModelRow>[] = [
    { accessorKey: 'code', header: 'Code' },
    { accessorKey: 'name', header: 'Modèle' },
    { accessorKey: 'category', header: 'Catégorie' },
    { accessorKey: 'totalQty', header: 'Pièces produites' },
    {
      accessorKey: 'totalCost',
      header: 'Coût sous-traitance HT',
      cell: ({ row }) => formatCurrency(row.original.totalCost),
    },
    {
      accessorKey: 'avgCostPerPiece',
      header: 'Coût moyen / pièce',
      cell: ({ row }) => <strong className="text-brand-red">{formatCurrency(row.original.avgCostPerPiece)}</strong>,
    },
  ];

  const clientCols: ColumnDef<CostByClientRow>[] = [
    { accessorKey: 'reference', header: 'Réf. Client' },
    { accessorKey: 'clientName', header: 'Client' },
    { accessorKey: 'ordersCount', header: 'Lots ateliers' },
    { accessorKey: 'totalQty', header: 'Quantité' },
    {
      accessorKey: 'totalSubcontractCost',
      header: 'Coût sous-traitance HT',
      cell: ({ row }) => <strong>{formatCurrency(row.original.totalSubcontractCost)}</strong>,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-brand-red" />
            Rapports &amp; Analyses
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Scorecards partenaires, coût de façon par pièce/modèle et synthèse par commande client
          </p>
        </div>
        <a href="/api/reports/pdf" target="_blank" rel="noopener noreferrer">
          <Button>
            <FileText className="h-4 w-4" /> Exporter Rapport PDF
          </Button>
        </a>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Scorecards Sous-traitants</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={scorecardCols}
            data={scorecards}
            searchPlaceholder="Rechercher un atelier..."
            exportFilename="tenuepro-scorecards.csv"
            exportHeaders={['Code', 'Atelier', 'Gouvernorat', 'Commandes', 'Qualité', 'Délais', 'Score']}
            exportRowMapper={(r) => [r.code, r.companyName, r.governorate, r.ordersCount, r.qualityScore, r.deliveryScore, r.score]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">2. Coût par pièce &amp; par modèle</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={modelCols}
            data={costByModel}
            searchPlaceholder="Rechercher un modèle..."
            exportFilename="tenuepro-cout-par-modele.csv"
            exportHeaders={['Code', 'Modèle', 'Catégorie', 'Pièces', 'Coût Total HT', 'Coût/Pièce']}
            exportRowMapper={(r) => [r.code, r.name, r.category, r.totalQty, r.totalCost, r.avgCostPerPiece.toFixed(2)]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">3. Coût sous-traitance par dossier client</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={clientCols}
            data={costByClient}
            searchPlaceholder="Rechercher un client..."
            exportFilename="tenuepro-cout-par-client.csv"
            exportHeaders={['Réf.', 'Client', 'Lots', 'Pièces', 'Coût Total HT']}
            exportRowMapper={(r) => [r.reference, r.clientName, r.ordersCount, r.totalQty, r.totalSubcontractCost]}
          />
        </CardContent>
      </Card>
    </div>
  );
}
