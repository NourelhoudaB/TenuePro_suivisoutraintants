import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const deductionSchema = z.object({
  subcontractorId: z.string().min(1),
  invoiceId: z.string().optional().nullable(),
  orderId: z.string().optional().nullable(),
  reason: z.enum(['DEFECTS', 'LOST_MATERIAL', 'DELAY', 'OTHER']),
  amount: z.coerce.number().positive(),
  description: z.string().min(3),
});

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth([
    'ADMIN',
    'ACCOUNTANT',
    'PRODUCTION_MANAGER',
    'QUALITY_CONTROLLER',
  ]);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = deductionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données déduction invalides' }, { status: 400 });
  }

  const d = parsed.data;
  const created = await prisma.deduction.create({
    data: {
      subcontractorId: d.subcontractorId,
      invoiceId: d.invoiceId || null,
      orderId: d.orderId || null,
      reason: d.reason,
      amount: d.amount,
      description: d.description,
      createdById: user.id,
    },
  });

  if (d.invoiceId) {
    const inv = await prisma.invoice.findUnique({ where: { id: d.invoiceId } });
    if (inv) {
      const nextDeductions = Math.round((inv.deductionsTotal + d.amount) * 100) / 100;
      const nextTotal = Math.max(0, Math.round((inv.subtotal + inv.taxAmount - nextDeductions) * 100) / 100);
      await prisma.invoice.update({
        where: { id: inv.id },
        data: {
          deductionsTotal: nextDeductions,
          totalAmount: nextTotal,
        },
      });
    }
  }

  await createAuditLog({
    userId: user.id,
    action: 'CREATE_DEDUCTION',
    entityType: 'Deduction',
    entityId: created.id,
    details: { reason: d.reason, amount: d.amount },
  });

  return NextResponse.json(created, { status: 201 });
}
