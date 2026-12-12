import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth, createAuditLog } from '@/lib/permissions';

const modelSchema = z.object({
  code: z.string().min(2),
  name: z.string().min(2),
  category: z.enum([
    'BLOUSE',
    'CHEF',
    'COIFFURE',
    'TABLIER',
    'FEMME_DE_SERVICE',
    'TSHIRT_PULL',
    'MEDICAL',
    'INDUSTRIEL',
    'AGRICULTURE',
    'ACCESSOIRE',
  ]),
  description: z.string().optional().nullable(),
  hasEmbroidery: z.boolean().default(false),
  hasPrinting: z.boolean().default(false),
  defaultUnitPrice: z.coerce.number().positive(),
  sizes: z.array(z.string()).min(1),
  colors: z.array(z.string()).min(1),
  defaultNomenclature: z
    .array(
      z.object({
        component: z.string().min(1),
        category: z.string().default('Mercerie'),
        quantityPerPiece: z.coerce.number().positive(),
        unit: z.string().default('pièce'),
        suppliedBy: z.enum(['TENUE_PRO', 'SUBCONTRACTOR']).default('TENUE_PRO'),
        notes: z.string().optional(),
      })
    )
    .optional(),
  defaultOperations: z
    .array(
      z.object({
        step: z.coerce.number().int().positive(),
        name: z.string().min(1),
        assignedTo: z.enum(['SUBCONTRACTOR', 'TENUE_PRO']).default('SUBCONTRACTOR'),
        description: z.string().optional(),
      })
    )
    .optional(),
});

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth(['ADMIN', 'PRODUCTION_MANAGER']);
  if (error) return error;

  const body = await request.json().catch(() => null);
  const parsed = modelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données modèle invalides' }, { status: 400 });
  }

  try {
    const created = await prisma.productModel.create({
      data: parsed.data,
    });
    await createAuditLog({
      userId: user.id,
      action: 'CREATE_PRODUCT_MODEL',
      entityType: 'ProductModel',
      entityId: created.id,
      details: { code: created.code, name: created.name },
    });
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Code modèle déjà existant' }, { status: 400 });
  }
}
