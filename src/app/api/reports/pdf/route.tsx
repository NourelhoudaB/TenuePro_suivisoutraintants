import React from 'react';
import { NextResponse } from 'next/server';
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from '@react-pdf/renderer';
import { prisma } from '@/lib/prisma';
import { requireApiAuth } from '@/lib/permissions';

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 9.5, fontFamily: 'Helvetica', color: '#111827' },
  header: { backgroundColor: '#DC2626', color: '#FFF', padding: 12, marginBottom: 16 },
  title: { fontSize: 16, fontWeight: 'bold' },
  subtitle: { fontSize: 10, marginTop: 2 },
  sectionTitle: { fontSize: 12, fontWeight: 'bold', marginTop: 12, marginBottom: 6, color: '#DC2626' },
  rowHead: { flexDirection: 'row', backgroundColor: '#F3F4F6', padding: 5, fontWeight: 'bold', borderBottomWidth: 1, borderColor: '#D1D5DB' },
  row: { flexDirection: 'row', padding: 5, borderBottomWidth: 1, borderColor: '#E5E7EB' },
  c1: { width: '32%' },
  c2: { width: '16%' },
  c3: { width: '16%', textAlign: 'right' },
  c4: { width: '16%', textAlign: 'right' },
  c5: { width: '20%', textAlign: 'right' },
});

export async function GET() {
  const { error } = await requireApiAuth([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'ACCOUNTANT',
    'QUALITY_CONTROLLER',
  ]);
  if (error) return error;

  const [subcontractors, orders] = await Promise.all([
    prisma.subcontractor.findMany({
      include: { _count: { select: { orders: true, inspections: true } } },
      orderBy: { score: 'desc' },
    }),
    prisma.subcontractOrder.findMany({
      include: { productModel: true },
    }),
  ]);

  const modelStats = new Map<string, { name: string; qty: number; totalCost: number }>();
  for (const o of orders) {
    const cur = modelStats.get(o.productModelId) || {
      name: o.productModel.name,
      qty: 0,
      totalCost: 0,
    };
    cur.qty += o.totalQuantity;
    cur.totalCost += o.totalAmount;
    modelStats.set(o.productModelId, cur);
  }

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>TENUE PRO — RAPPORT SOUS-TRAITANCE</Text>
          <Text style={styles.subtitle}>
            Scorecards ateliers &amp; coût de revient par modèle • {new Date().toLocaleDateString('fr-TN')}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>1. Scorecards Sous-traitants</Text>
        <View style={styles.rowHead}>
          <Text style={styles.c1}>Atelier</Text>
          <Text style={styles.c2}>Gouvernorat</Text>
          <Text style={styles.c3}>Qualité</Text>
          <Text style={styles.c4}>Délais</Text>
          <Text style={styles.c5}>Score Global</Text>
        </View>
        {subcontractors.map((sc) => (
          <View key={sc.id} style={styles.row}>
            <Text style={styles.c1}>{sc.companyName}</Text>
            <Text style={styles.c2}>{sc.governorate}</Text>
            <Text style={styles.c3}>{sc.qualityScore.toFixed(1)}</Text>
            <Text style={styles.c4}>{sc.deliveryScore.toFixed(1)}</Text>
            <Text style={styles.c5}>{sc.score.toFixed(1)} / 100</Text>
          </View>
        ))}

        <Text style={styles.sectionTitle}>2. Coût moyen par pièce &amp; modèle</Text>
        <View style={styles.rowHead}>
          <Text style={{ width: '44%' }}>Modèle</Text>
          <Text style={{ width: '18%', textAlign: 'right' }}>Pièces</Text>
          <Text style={{ width: '20%', textAlign: 'right' }}>Coût Total HT</Text>
          <Text style={{ width: '18%', textAlign: 'right' }}>Coût / Pièce</Text>
        </View>
        {Array.from(modelStats.values()).map((m, idx) => (
          <View key={idx} style={styles.row}>
            <Text style={{ width: '44%' }}>{m.name}</Text>
            <Text style={{ width: '18%', textAlign: 'right' }}>{m.qty}</Text>
            <Text style={{ width: '20%', textAlign: 'right' }}>{m.totalCost.toFixed(2)} TND</Text>
            <Text style={{ width: '18%', textAlign: 'right' }}>
              {m.qty > 0 ? (m.totalCost / m.qty).toFixed(2) : '0.00'} TND
            </Text>
          </View>
        ))}
      </Page>
    </Document>
  );

  const buf = await renderToBuffer(doc);
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="rapport-tenuepro.pdf"',
    },
  });
}
