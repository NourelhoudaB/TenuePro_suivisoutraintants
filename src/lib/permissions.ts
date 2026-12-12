import { NextResponse } from 'next/server';
import type { UserRole } from '@prisma/client';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  subcontractorId: string | null;
  locale: string;
}

export const INTERNAL_ROLES: UserRole[] = [
  'ADMIN',
  'PRODUCTION_MANAGER',
  'QUALITY_CONTROLLER',
  'STOREKEEPER',
  'ACCOUNTANT',
];

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    email: session.user.email ?? '',
    name: session.user.name ?? '',
    role: session.user.role,
    subcontractorId: session.user.subcontractorId ?? null,
    locale: session.user.locale ?? 'fr',
  };
}

export async function requireApiAuth(allowedRoles?: UserRole[]): Promise<
  | { user: SessionUser; error: null }
  | { user: null; error: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: 'Non authentifié' }, { status: 401 }),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      user: null,
      error: NextResponse.json({ error: 'Accès refusé pour ce rôle' }, { status: 403 }),
    };
  }
  return { user, error: null };
}

export function isInternalUser(role: UserRole): boolean {
  return INTERNAL_ROLES.includes(role);
}

export const ROLE_LABELS_FR: Record<UserRole, string> = {
  ADMIN: 'Administrateur',
  PRODUCTION_MANAGER: 'Responsable Production',
  QUALITY_CONTROLLER: 'Contrôleur Qualité',
  STOREKEEPER: 'Magasinier',
  ACCOUNTANT: 'Comptable',
  SUBCONTRACTOR: 'Sous-traitant',
};

export async function createAuditLog(params: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        details: params.details ? JSON.parse(JSON.stringify(params.details)) : undefined,
      },
    });
  } catch (err) {
    console.error('[AuditLog] Failed to write audit log:', err);
  }
}
