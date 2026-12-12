import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const paymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.coerce.number().positive(),
  paymentDate: z.string().optional(),
  method: z.enum(['VIREMENT', 'CHEQUE', 'ESPECES', 'TRAITE']).default('VIREMENT'),
  reference: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth(['ADMIN', 'ACCOUNTANT']);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = paymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données paiement invalides' }, { status: 400 });
  }

  const data = parsed.data;
  const invoice = await prisma.invoice.findUnique({ where: { id: data.invoiceId } });
  if (!invoice) {
    return NextResponse.json({ error: 'Facture introuvable' }, { status: 404 });
  }

  const newPaid = Math.round((invoice.paidAmount + data.amount) * 100) / 100;
  const nextStatus = newPaid >= invoice.totalAmount ? 'PAID' : 'PARTIALLY_PAID';

  const [payment] = await prisma.$transaction([
    prisma.payment.create({
      data: {
        invoiceId: invoice.id,
        subcontractorId: invoice.subcontractorId,
        amount: data.amount,
        paymentDate: data.paymentDate ? new Date(data.paymentDate) : new Date(),
        method: data.method,
        reference: data.reference || null,
        notes: data.notes || null,
        recordedById: user.id,
      },
    }),
    prisma.invoice.update({
      where: { id: invoice.id },
      data: {
        paidAmount: newPaid,
        status: nextStatus,
      },
    }),
  ]);

  if (nextStatus === 'PAID' && invoice.orderId) {
    const order = await prisma.subcontractOrder.findUnique({ where: { id: invoice.orderId } });
    if (order && order.status === 'INVOICED') {
      await prisma.subcontractOrder.update({
        where: { id: order.id },
        data: {
          status: 'PAID',
          statusHistory: {
            create: {
              fromStatus: 'INVOICED',
              toStatus: 'PAID',
              reason: `Facture ${invoice.invoiceNumber} soldée`,
              changedById: user.id,
            },
          },
        },
      });
    }
  }

  await createAuditLog({
    userId: user.id,
    action: 'RECORD_PAYMENT',
    entityType: 'Payment',
    entityId: payment.id,
    details: { invoiceNumber: invoice.invoiceNumber, amount: data.amount, method: data.method },
  });

  return NextResponse.json(payment, { status: 201 });
}
