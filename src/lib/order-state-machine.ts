import type { OrderStatus, UserRole } from '@prisma/client';

/**
 * Valid Order Status State Machine
 *
 * DRAFT -> SENT -> ACCEPTED -> MATERIAL_DELIVERED -> IN_PRODUCTION ->
 * READY_FOR_INSPECTION -> INSPECTED -> DELIVERED -> INVOICED -> PAID
 *
 * Plus:
 * - REFUSED (from SENT)
 * - CANCELLED (from DRAFT, SENT, ACCEPTED, REFUSED, MATERIAL_DELIVERED)
 * - Rework loop: INSPECTED -> IN_PRODUCTION, READY_FOR_INSPECTION -> IN_PRODUCTION
 * - Partial deliveries: DELIVERED -> IN_PRODUCTION (remaining batch) or DELIVERED -> DELIVERED
 * - Re-send after REFUSED: REFUSED -> SENT
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  DRAFT: ['SENT', 'CANCELLED'],
  SENT: ['ACCEPTED', 'REFUSED', 'CANCELLED'],
  REFUSED: ['SENT', 'CANCELLED'],
  ACCEPTED: ['MATERIAL_DELIVERED', 'IN_PRODUCTION', 'CANCELLED'],
  MATERIAL_DELIVERED: ['IN_PRODUCTION', 'CANCELLED'],
  IN_PRODUCTION: ['READY_FOR_INSPECTION', 'CANCELLED'],
  READY_FOR_INSPECTION: ['INSPECTED', 'IN_PRODUCTION'],
  INSPECTED: ['DELIVERED', 'IN_PRODUCTION'],
  DELIVERED: ['INVOICED', 'IN_PRODUCTION'],
  INVOICED: ['PAID'],
  PAID: [],
  CANCELLED: [],
};

export const ROLE_ALLOWED_TRANSITIONS: Record<UserRole, Partial<Record<OrderStatus, OrderStatus[]>>> = {
  ADMIN: ORDER_TRANSITIONS,
  PRODUCTION_MANAGER: {
    DRAFT: ['SENT', 'CANCELLED'],
    SENT: ['ACCEPTED', 'REFUSED', 'CANCELLED'],
    REFUSED: ['SENT', 'CANCELLED'],
    ACCEPTED: ['MATERIAL_DELIVERED', 'IN_PRODUCTION', 'CANCELLED'],
    MATERIAL_DELIVERED: ['IN_PRODUCTION', 'CANCELLED'],
    IN_PRODUCTION: ['READY_FOR_INSPECTION', 'CANCELLED'],
    READY_FOR_INSPECTION: ['IN_PRODUCTION'],
    INSPECTED: ['DELIVERED', 'IN_PRODUCTION'],
    DELIVERED: ['INVOICED', 'IN_PRODUCTION'],
  },
  STOREKEEPER: {
    ACCEPTED: ['MATERIAL_DELIVERED'],
    INSPECTED: ['DELIVERED'],
  },
  QUALITY_CONTROLLER: {
    READY_FOR_INSPECTION: ['INSPECTED', 'IN_PRODUCTION'],
    INSPECTED: ['IN_PRODUCTION'],
  },
  ACCOUNTANT: {
    DELIVERED: ['INVOICED'],
    INVOICED: ['PAID'],
  },
  SUBCONTRACTOR: {
    SENT: ['ACCEPTED', 'REFUSED'],
    MATERIAL_DELIVERED: ['IN_PRODUCTION'],
    IN_PRODUCTION: ['READY_FOR_INSPECTION'],
  },
};

export function isValidOrderTransition(from: OrderStatus, to: OrderStatus): boolean {
  const allowed = ORDER_TRANSITIONS[from] ?? [];
  return allowed.includes(to);
}

export function canRoleTransitionOrder(
  role: UserRole,
  from: OrderStatus,
  to: OrderStatus
): boolean {
  if (!isValidOrderTransition(from, to)) return false;
  if (role === 'ADMIN') return true;
  const roleAllowed = ROLE_ALLOWED_TRANSITIONS[role]?.[from] ?? [];
  return roleAllowed.includes(to);
}

export function getAllowedNextStatuses(role: UserRole, current: OrderStatus): OrderStatus[] {
  const validNext = ORDER_TRANSITIONS[current] ?? [];
  if (role === 'ADMIN') return validNext;
  const roleAllowed = ROLE_ALLOWED_TRANSITIONS[role]?.[current] ?? [];
  return validNext.filter((s) => roleAllowed.includes(s));
}

export function isReworkTransition(from: OrderStatus, to: OrderStatus): boolean {
  return (from === 'READY_FOR_INSPECTION' || from === 'INSPECTED') && to === 'IN_PRODUCTION';
}

export const ORDER_STATUS_LABELS_FR: Record<OrderStatus, string> = {
  DRAFT: 'Brouillon',
  SENT: 'Envoyée',
  ACCEPTED: 'Acceptée',
  REFUSED: 'Refusée',
  MATERIAL_DELIVERED: 'Matière livrée',
  IN_PRODUCTION: 'En production',
  READY_FOR_INSPECTION: 'Prête pour contrôle',
  INSPECTED: 'Contrôlée',
  DELIVERED: 'Livrée',
  INVOICED: 'Facturée',
  PAID: 'Payée',
  CANCELLED: 'Annulée',
};

export const ORDER_STATUS_BADGE_VARIANT: Record<
  OrderStatus,
  'default' | 'success' | 'warning' | 'danger' | 'neutral'
> = {
  DRAFT: 'neutral',
  SENT: 'warning',
  ACCEPTED: 'warning',
  REFUSED: 'danger',
  MATERIAL_DELIVERED: 'warning',
  IN_PRODUCTION: 'warning',
  READY_FOR_INSPECTION: 'warning',
  INSPECTED: 'success',
  DELIVERED: 'success',
  INVOICED: 'success',
  PAID: 'success',
  CANCELLED: 'danger',
};
