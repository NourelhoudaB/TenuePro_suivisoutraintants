import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/permissions';
import { FinancesClient } from '@/components/finances/finances-client';

export const dynamic = 'force-dynamic';

export default async function FinancesPage() {
  const user = await getSessionUser();

  const [invoices, payments, deductions, priceLists, subcontractors, orders, models] =
    await Promise.all([
      prisma.invoice.findMany({
        include: {
          subcontractor: { select: { id: true, companyName: true, code: true } },
          order: { select: { orderNumber: true } },
        },
        orderBy: { issueDate: 'desc' },
      }),
      prisma.payment.findMany({
        include: {
          invoice: { select: { invoiceNumber: true } },
          subcontractor: { select: { companyName: true } },
        },
        orderBy: { paymentDate: 'desc' },
      }),
      prisma.deduction.findMany({
        include: {
          subcontractor: { select: { companyName: true } },
          invoice: { select: { invoiceNumber: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.subcontractorPriceList.findMany({
        include: {
          subcontractor: { select: { companyName: true } },
          productModel: { select: { name: true, code: true } },
        },
      }),
      prisma.subcontractor.findMany({
        select: { id: true, code: true, companyName: true },
        orderBy: { companyName: 'asc' },
      }),
      prisma.subcontractOrder.findMany({
        where: { status: { in: ['DELIVERED', 'INVOICED', 'INSPECTED'] } },
        select: { id: true, orderNumber: true, subcontractorId: true, totalAmount: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.productModel.findMany({
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
      }),
    ]);

  const statements = subcontractors.map((sc) => {
    const scInv = invoices.filter((i) => i.subcontractorId === sc.id);
    const totalInvoiced = scInv.reduce((s, i) => s + i.totalAmount, 0);
    const totalPaid = scInv.reduce((s, i) => s + i.paidAmount, 0);
    const totalDeductions = scInv.reduce((s, i) => s + i.deductionsTotal, 0);
    return {
      subcontractorId: sc.id,
      code: sc.code,
      companyName: sc.companyName,
      totalInvoiced,
      totalPaid,
      totalDeductions,
      balanceDue: Math.max(0, totalInvoiced - totalPaid),
    };
  });

  const canEdit = ['ADMIN', 'ACCOUNTANT'].includes(user?.role || '');

  return (
    <FinancesClient
      invoices={JSON.parse(JSON.stringify(invoices))}
      payments={JSON.parse(JSON.stringify(payments))}
      deductions={JSON.parse(JSON.stringify(deductions))}
      priceLists={JSON.parse(JSON.stringify(priceLists))}
      statements={statements}
      subcontractors={subcontractors}
      orders={orders}
      models={models}
      canEdit={canEdit}
    />
  );
}
