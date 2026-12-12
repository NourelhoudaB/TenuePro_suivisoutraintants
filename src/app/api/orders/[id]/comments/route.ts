import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiAuth } from '@/lib/permissions';

const commentSchema = z.object({
  content: z.string().min(1, 'Message vide').max(2000),
  isInternal: z.boolean().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireApiAuth();
  if (error) return error;

  const order = await prisma.subcontractOrder.findUnique({ where: { id: params.id } });
  if (!order) {
    return NextResponse.json({ error: 'Commande introuvable' }, { status: 404 });
  }
  if (user.role === 'SUBCONTRACTOR' && order.subcontractorId !== user.subcontractorId) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Message invalide' }, { status: 400 });
  }

  const created = await prisma.comment.create({
    data: {
      orderId: order.id,
      authorId: user.id,
      content: parsed.data.content.trim(),
      isInternal: user.role === 'SUBCONTRACTOR' ? false : Boolean(parsed.data.isInternal),
    },
    include: {
      author: { select: { name: true, role: true } },
    },
  });

  return NextResponse.json(created, { status: 201 });
}
