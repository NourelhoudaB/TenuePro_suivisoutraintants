import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const settingsSchema = z.object({
  name: z.string().min(2),
  announcementBar: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
  whatsapp: z.string().min(6),
  address: z.string().min(2),
  matriculeFiscal: z.string().optional(),
  defaultLocale: z.enum(['fr', 'ar']).default('fr'),
});

export async function PUT(request: Request) {
  const { user, error } = await requireApiAuth(['ADMIN']);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Paramètres invalides' }, { status: 400 });
  }

  const updated = await prisma.appSetting.upsert({
    where: { key: 'company' },
    update: { value: parsed.data },
    create: { key: 'company', value: parsed.data },
  });

  await createAuditLog({
    userId: user.id,
    action: 'UPDATE_COMPANY_SETTINGS',
    entityType: 'AppSetting',
    entityId: updated.id,
  });

  return NextResponse.json(updated);
}
