import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const invoiceSchema = z.object({
  subcontractorId: z.string().min(1),
  orderId: z.string().optional().nullable(),
  dueDate: z.string().min(1),
  subtotal: z.coerce.number().positive(),
  taxRate: z.coerce.number().min(0).max(100).default(19),
  deductionsTotal: z.coerce.number().min(0).default(0),
  notes: z.string().optional().nullable(),
});

export async function GET() {
  const { user, error } = await requireApiAuth();
  if (error) return error;

  const where =
    user.role === 'SUBCONTRACTOR'
      ? { subcontractorId: user.subcontractorId || '__none__' }
      : undefined;

  const invoices = await prisma.invoice.findMany({
    where,
    include: {
      subcontractor: { select: { id: true, code: true, companyName: true } },
      order: { select: { id: true, orderNumber: true } },
      payments: true,
      deductions: true,
    },
    orderBy: { issueDate: 'desc' },
  });

  return NextResponse.json(invoices);
}

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth([
    'ADMIN',
    'ACCOUNTANT',
    'PRODUCTION_MANAGER',
  ]);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = invoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données facture invalides' }, { status: 400 });
  }

  const d = parsed.data;
  const taxAmount = Math.round(d.subtotal * (d.taxRate / 100) * 100) / 100;
  const totalAmount = Math.max(
    0,
    Math.round((d.subtotal + taxAmount - d.deductionsTotal) * 100) / 100
  );

  const count = await prisma.invoice.count();
  const invoiceNumber = `FAC-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

  const created = await prisma.invoice.create({
    data: {
      invoiceNumber,
      subcontractorId: d.subcontractorId,
      orderId: d.orderId || null,
      dueDate: new Date(d.dueDate),
      subtotal: d.subtotal,
      taxRate: d.taxRate,
      taxAmount,
      deductionsTotal: d.deductionsTotal,
      totalAmount,
      status: 'PENDING',
      notes: d.notes || null,
    },
  });

  if (d.orderId) {
    const order = await prisma.subcontractOrder.findUnique({ where: { id: d.orderId } });
    if (order && order.status === 'DELIVERED') {
      await prisma.subcontractOrder.update({
        where: { id: order.id },
        data: {
          status: 'INVOICED',
          statusHistory: {
            create: {
              fromStatus: 'DELIVERED',
              toStatus: 'INVOICED',
              reason: `Facture ${invoiceNumber} enregistrée`,
              changedById: user.id,
            },
          },
        },
      });
    }
  }

  await createAuditLog({
    userId: user.id,
    action: 'CREATE_INVOICE',
    entityType: 'Invoice',
    entityId: created.id,
    details: { invoiceNumber, totalAmount },
  });

  return NextResponse.json(created, { status: 201 });
}
