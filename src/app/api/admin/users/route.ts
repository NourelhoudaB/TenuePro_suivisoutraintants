import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  password: z.string().min(8),
  role: z.enum([
    'ADMIN',
    'PRODUCTION_MANAGER',
    'QUALITY_CONTROLLER',
    'STOREKEEPER',
    'ACCOUNTANT',
    'SUBCONTRACTOR',
  ]),
  phone: z.string().optional().nullable(),
  subcontractorId: z.string().optional().nullable(),
});

const patchUserSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean().optional(),
  role: z
    .enum([
      'ADMIN',
      'PRODUCTION_MANAGER',
      'QUALITY_CONTROLLER',
      'STOREKEEPER',
      'ACCOUNTANT',
      'SUBCONTRACTOR',
    ])
    .optional(),
});

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth(['ADMIN']);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données utilisateur invalides (mot de passe ≥ 8 car.)' }, { status: 400 });
  }

  const d = parsed.data;
  const passwordHash = await bcrypt.hash(d.password, 10);

  try {
    const created = await prisma.user.create({
      data: {
        email: d.email.toLowerCase().trim(),
        name: d.name,
        passwordHash,
        role: d.role,
        phone: d.phone || null,
        subcontractorId: d.role === 'SUBCONTRACTOR' ? d.subcontractorId || null : null,
      },
      select: { id: true, email: true, name: true, role: true, isActive: true },
    });

    await createAuditLog({
      userId: user.id,
      action: 'CREATE_USER',
      entityType: 'User',
      entityId: created.id,
      details: { email: created.email, role: created.role },
    });

    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Email déjà utilisé' }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const { user, error } = await requireApiAuth(['ADMIN']);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: parsed.data.id },
    data: {
      isActive: parsed.data.isActive,
      role: parsed.data.role,
    },
    select: { id: true, email: true, name: true, role: true, isActive: true },
  });

  await createAuditLog({
    userId: user.id,
    action: 'UPDATE_USER',
    entityType: 'User',
    entityId: updated.id,
    details: parsed.data,
  });

  return NextResponse.json(updated);
}
