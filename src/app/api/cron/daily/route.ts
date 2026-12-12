import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

/**
 * Daily automated alert check endpoint.
 * Call via cron-job.org or GitHub Actions with header:
 *   Authorization: Bearer <CRON_SECRET>
 */
export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 86400000);
  const in5Days = new Date(now.getTime() + 5 * 86400000);

  const [lateOrders, expiringDocs, dueInvoices, internalUsers] = await Promise.all([
    prisma.subcontractOrder.findMany({
      where: {
        deadline: { lt: now },
        status: {
          notIn: ['DELIVERED', 'INVOICED', 'PAID', 'CANCELLED', 'REFUSED', 'DRAFT'],
        },
      },
      include: { subcontractor: true },
    }),
    prisma.subcontractorDocument.findMany({
      where: { expiryDate: { lte: in30Days } },
      include: { subcontractor: true },
    }),
    prisma.invoice.findMany({
      where: {
        dueDate: { lte: in5Days },
        status: { in: ['PENDING', 'PARTIALLY_PAID'] },
      },
      include: { subcontractor: true },
    }),
    prisma.user.findMany({
      where: {
        isActive: true,
        role: { in: ['ADMIN', 'PRODUCTION_MANAGER', 'ACCOUNTANT'] },
      },
      select: { id: true, email: true, role: true },
    }),
  ]);

  const notificationsToCreate: {
    userId: string;
    type: 'LATE_ORDER' | 'EXPIRING_DOC' | 'PAYMENT_DUE';
    title: string;
    message: string;
    link: string;
  }[] = [];

  for (const mgr of internalUsers.filter((u) => u.role === 'ADMIN' || u.role === 'PRODUCTION_MANAGER')) {
    for (const o of lateOrders) {
      notificationsToCreate.push({
        userId: mgr.id,
        type: 'LATE_ORDER',
        title: `Retard détecté : ${o.orderNumber}`,
        message: `${o.subcontractor.companyName} — échéance dépassée (${o.deadline.toLocaleDateString('fr-TN')}).`,
        link: `/orders/${o.id}`,
      });
    }
    for (const doc of expiringDocs) {
      notificationsToCreate.push({
        userId: mgr.id,
        type: 'EXPIRING_DOC',
        title: `Document expirant : ${doc.title}`,
        message: `${doc.subcontractor.companyName} — expiration le ${doc.expiryDate?.toLocaleDateString('fr-TN')}.`,
        link: `/subcontractors/${doc.subcontractorId}`,
      });
    }
  }

  for (const acc of internalUsers.filter((u) => u.role === 'ADMIN' || u.role === 'ACCOUNTANT')) {
    for (const inv of dueInvoices) {
      notificationsToCreate.push({
        userId: acc.id,
        type: 'PAYMENT_DUE',
        title: `Échéance facture : ${inv.invoiceNumber}`,
        message: `${inv.subcontractor.companyName} — solde ${(inv.totalAmount - inv.paidAmount).toFixed(2)} TND.`,
        link: `/finances`,
      });
    }
  }

  if (notificationsToCreate.length > 0) {
    await prisma.notification.createMany({ data: notificationsToCreate });
  }

  // Send consolidated daily digest email to Admin/Managers
  let emailResult = { ok: true, provider: 'skipped' };
  const recipientEmails = internalUsers.map((u) => u.email);
  if (
    recipientEmails.length > 0 &&
    (lateOrders.length > 0 || expiringDocs.length > 0 || dueInvoices.length > 0)
  ) {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px;">
        <div style="background: #DC2626; color: #fff; padding: 14px; font-weight: bold;">
          TENUE PRO – Rapport Quotidien Sous-traitants
        </div>
        <div style="padding: 16px; border: 1px solid #e5e7eb;">
          <p>Voici le résumé des alertes du jour :</p>
          <ul>
            <li><strong>${lateOrders.length}</strong> commande(s) en retard</li>
            <li><strong>${expiringDocs.length}</strong> document(s) sous-traitant expirant sous 30 jours</li>
            <li><strong>${dueInvoices.length}</strong> facture(s) à échéance sous 5 jours</li>
          </ul>
          <p><a href="${process.env.APP_URL || 'http://localhost:3000'}/dashboard" style="color: #DC2626;">Ouvrir Tenue Pro</a></p>
        </div>
      </div>
    `;
    emailResult = await sendEmail({
      to: recipientEmails,
      subject: `[Tenue Pro] Alertes du jour (${lateOrders.length} retards, ${expiringDocs.length} docs)`,
      html,
    });
  }

  return NextResponse.json({
    ok: true,
    lateOrders: lateOrders.length,
    expiringDocs: expiringDocs.length,
    dueInvoices: dueInvoices.length,
    notificationsCreated: notificationsToCreate.length,
    email: emailResult,
  });
}

export async function GET(request: Request) {
  return POST(request);
}
