import React from 'react';
import { NextResponse } from 'next/server';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from '@react-pdf/renderer';
import { prisma } from '@/lib/prisma';
import { requireApiAuth } from '@/lib/permissions';
import {
  DELIVERY_CONDITION_LABELS_FR,
  type MissingDeliveryItem,
  type NomenclatureItem,
  type PieceOperationItem,
} from '@/lib/nomenclature';

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 10,
    fontFamily: 'Helvetica',
    color: '#111827',
  },
  banner: {
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    padding: 10,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  docType: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  box: {
    width: '48%',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 10,
    borderRadius: 4,
  },
  boxTitle: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#DC2626',
    marginBottom: 5,
    textTransform: 'uppercase',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderBottomWidth: 1,
    borderColor: '#D1D5DB',
    padding: 6,
    fontWeight: 'bold',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderColor: '#E5E7EB',
    padding: 6,
  },
  col1: { width: '28%' },
  col2: { width: '16%' },
  col3: { width: '18%', textAlign: 'right' },
  col4: { width: '18%', textAlign: 'right' },
  col5: { width: '20%', textAlign: 'right' },
  summary: {
    marginTop: 14,
    alignItems: 'flex-end',
  },
  totalLine: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#DC2626',
    marginTop: 4,
  },
  signatures: {
    marginTop: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sigBox: {
    width: '44%',
    borderTopWidth: 1,
    borderColor: '#9CA3AF',
    paddingTop: 6,
    textAlign: 'center',
    fontSize: 9,
    color: '#4B5563',
  },
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 36,
    right: 36,
    textAlign: 'center',
    fontSize: 8,
    color: '#6B7280',
    borderTopWidth: 1,
    borderColor: '#E5E7EB',
    paddingTop: 6,
  },
});

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireApiAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') === 'bl' ? 'bl' : 'bc';

  const order = await prisma.subcontractOrder.findUnique({
    where: { id: params.id },
    include: {
      subcontractor: true,
      productModel: true,
      clientOrder: true,
      deliveries: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
  }
  if (user.role === 'SUBCONTRACTOR' && order.subcontractorId !== user.subcontractorId) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  const matrix = (order.quantityMatrix || {}) as Record<string, Record<string, number>>;
  const rows: { color: string; size: string; qty: number }[] = [];
  for (const [color, sizes] of Object.entries(matrix)) {
    for (const [size, qty] of Object.entries(sizes)) {
      if (Number(qty) > 0) {
        rows.push({ color, size, qty: Number(qty) });
      }
    }
  }

  const title = type === 'bl' ? 'BON DE LIVRAISON SOUS-TRAITANCE' : 'BON DE COMMANDE SOUS-TRAITANCE';
  const filename = `${type === 'bl' ? 'BL' : 'BC'}-${order.orderNumber}.pdf`;
  const nomenclature = (order.orderNomenclature as unknown as NomenclatureItem[] | null) || [];
  const operations = (order.assignedOperations as unknown as PieceOperationItem[] | null) || [];
  const expectedCondLabel =
    DELIVERY_CONDITION_LABELS_FR[order.expectedDeliveryCondition] || order.expectedDeliveryCondition;

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.banner}>
          <Text style={styles.brandTitle}>TENUE PRO TUNISIE</Text>
          <Text style={styles.docType}>{title}</Text>
        </View>

        <View style={styles.row}>
          <View style={styles.box}>
            <Text style={styles.boxTitle}>Donneur d&apos;ordre</Text>
            <Text>Tenue Pro SARL</Text>
            <Text>Tunis, Tunisie • tenuepro.tn</Text>
            <Text>N° Commande : {order.orderNumber}</Text>
            <Text>Date : {new Date(order.createdAt).toLocaleDateString('fr-TN')}</Text>
            <Text>Échéance : {new Date(order.deadline).toLocaleDateString('fr-TN')}</Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxTitle}>Sous-traitant</Text>
            <Text>{order.subcontractor.companyName}</Text>
            <Text>Code : {order.subcontractor.code}</Text>
            <Text>Contact : {order.subcontractor.contactName}</Text>
            <Text>Tél : {order.subcontractor.contactPhone}</Text>
            <Text>
              {order.subcontractor.address || ''} {order.subcontractor.governorate}
            </Text>
            {order.subcontractor.matriculeFiscal && (
              <Text>MF : {order.subcontractor.matriculeFiscal}</Text>
            )}
          </View>
        </View>

        <View style={{ marginBottom: 10 }}>
          <Text style={{ fontWeight: 'bold', fontSize: 11 }}>
            Modèle : {order.productModel.name} ({order.productModel.code})
          </Text>
          {order.clientOrder && (
            <Text style={{ color: '#4B5563', marginTop: 2 }}>
              Référence client : {order.clientOrder.reference} — {order.clientOrder.clientName}
            </Text>
          )}
          {order.instructions && (
            <Text style={{ marginTop: 4, color: '#374151' }}>
              Instructions : {order.instructions}
            </Text>
          )}
          <Text style={{ marginTop: 4, fontWeight: 'bold', color: '#DC2626' }}>
            État de livraison attendu : {expectedCondLabel}
          </Text>
          {order.deliveryConditions && (
            <Text style={{ marginTop: 2, color: '#374151' }}>
              Consignes : {order.deliveryConditions}
            </Text>
          )}
        </View>

        <View style={styles.tableHeader}>
          <Text style={styles.col1}>Couleur</Text>
          <Text style={styles.col2}>Taille</Text>
          <Text style={styles.col3}>Quantité</Text>
          <Text style={styles.col4}>{type === 'bc' ? 'P.U. (TND)' : 'Livré'}</Text>
          <Text style={styles.col5}>{type === 'bc' ? 'Total (TND)' : 'Observation'}</Text>
        </View>

        {rows.map((r, idx) => (
          <View key={idx} style={styles.tableRow}>
            <Text style={styles.col1}>{r.color}</Text>
            <Text style={styles.col2}>{r.size}</Text>
            <Text style={styles.col3}>{r.qty}</Text>
            <Text style={styles.col4}>
              {type === 'bc' ? order.unitPrice.toFixed(2) : `${r.qty}`}
            </Text>
            <Text style={styles.col5}>
              {type === 'bc' ? (r.qty * order.unitPrice).toFixed(2) : 'Conforme'}
            </Text>
          </View>
        ))}

        <View style={styles.summary}>
          <Text>Quantité totale commandée : {order.totalQuantity} pièces</Text>
          {type === 'bl' ? (
            <Text style={styles.totalLine}>
              Quantité totale livrée : {order.deliveredQuantity} pièces
            </Text>
          ) : (
            <Text style={styles.totalLine}>
              Montant Total HT : {order.totalAmount.toFixed(2)} {order.currency}
            </Text>
          )}
        </View>

        {type === 'bc' && operations.length > 0 && (
          <View style={{ marginTop: 12 }}>
            <Text style={styles.boxTitle}>Gamme opératoire &amp; responsabilité</Text>
            {operations.map((op, i) => (
              <Text key={i} style={{ fontSize: 8.5, marginBottom: 2 }}>
                {op.step}. {op.name} — [{op.assignedTo === 'SUBCONTRACTOR' ? 'À FAIRE PAR ATELIER' : 'TENUE PRO'}]
              </Text>
            ))}
          </View>
        )}

        {type === 'bc' && nomenclature.length > 0 && (
          <View style={{ marginTop: 10 }}>
            <Text style={styles.boxTitle}>Nomenclature pièce</Text>
            {nomenclature.map((n, i) => (
              <Text key={i} style={{ fontSize: 8.5, marginBottom: 2 }}>
                • {n.component} : {n.quantityPerPiece} {n.unit}/pce ({n.suppliedBy === 'TENUE_PRO' ? 'Fourni Tenue Pro' : 'Fourni Atelier'})
              </Text>
            ))}
          </View>
        )}

        {type === 'bc' && order.nonComplianceConsequences && (
          <View style={{ marginTop: 10, padding: 8, borderWidth: 1, borderColor: '#DC2626', backgroundColor: '#FEF2F2' }}>
            <Text style={{ fontSize: 8.5, fontWeight: 'bold', color: '#DC2626', marginBottom: 2 }}>
              CONSÉQUENCES EN CAS DE NON-CONFORMITÉ / MANQUEMENT :
            </Text>
            <Text style={{ fontSize: 8.5, color: '#7F1D1D' }}>{order.nonComplianceConsequences}</Text>
          </View>
        )}

        {type === 'bl' && order.deliveries.length > 0 && (
          <View style={{ marginTop: 12 }}>
            <Text style={styles.boxTitle}>Détail des réceptions &amp; manquements constatés</Text>
            {order.deliveries.map((del) => {
              const missing = (del.missingDetails as unknown as MissingDeliveryItem[] | null) || [];
              return (
                <View key={del.id} style={{ marginBottom: 4 }}>
                  <Text style={{ fontSize: 8.5, fontWeight: 'bold' }}>
                    {del.deliveryNumber} ({del.quantity} pcs) — {DELIVERY_CONDITION_LABELS_FR[del.receivedCondition]}
                  </Text>
                  {missing.length > 0 && (
                    <Text style={{ fontSize: 8.5, color: '#DC2626' }}>
                      Manquements : {missing.map((m) => `${m.item} (${m.missingQty})`).join(', ')}
                      {del.deductionAmount > 0 ? ` — Déduction: ${del.deductionAmount.toFixed(2)} TND` : ''}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.signatures}>
          <View style={styles.sigBox}>
            <Text>Cachet &amp; Signature Tenue Pro</Text>
          </View>
          <View style={styles.sigBox}>
            <Text>Cachet &amp; Signature Sous-traitant</Text>
          </View>
        </View>

        <Text style={styles.footer}>
          Tenue Pro – Suivi Sous-traitants • Document généré automatiquement le{' '}
          {new Date().toLocaleDateString('fr-TN')}
        </Text>
      </Page>
    </Document>
  );

  const pdfBuffer = await renderToBuffer(doc);

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${filename}"`,
    },
  });
}
