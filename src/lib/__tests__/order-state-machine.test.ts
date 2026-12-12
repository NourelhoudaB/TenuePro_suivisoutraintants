import { describe, it, expect } from 'vitest';
import {
  isValidOrderTransition,
  canRoleTransitionOrder,
  getAllowedNextStatuses,
  isReworkTransition,
} from '../order-state-machine';

describe('Order Status State Machine', () => {
  it('allows valid forward workflow transitions', () => {
    expect(isValidOrderTransition('DRAFT', 'SENT')).toBe(true);
    expect(isValidOrderTransition('SENT', 'ACCEPTED')).toBe(true);
    expect(isValidOrderTransition('ACCEPTED', 'MATERIAL_DELIVERED')).toBe(true);
    expect(isValidOrderTransition('MATERIAL_DELIVERED', 'IN_PRODUCTION')).toBe(true);
    expect(isValidOrderTransition('IN_PRODUCTION', 'READY_FOR_INSPECTION')).toBe(true);
    expect(isValidOrderTransition('READY_FOR_INSPECTION', 'INSPECTED')).toBe(true);
    expect(isValidOrderTransition('INSPECTED', 'DELIVERED')).toBe(true);
    expect(isValidOrderTransition('DELIVERED', 'INVOICED')).toBe(true);
    expect(isValidOrderTransition('INVOICED', 'PAID')).toBe(true);
  });

  it('blocks invalid transitions and terminal states', () => {
    expect(isValidOrderTransition('DRAFT', 'PAID')).toBe(false);
    expect(isValidOrderTransition('SENT', 'DELIVERED')).toBe(false);
    expect(isValidOrderTransition('PAID', 'IN_PRODUCTION')).toBe(false);
    expect(isValidOrderTransition('CANCELLED', 'SENT')).toBe(false);
  });

  it('supports rework loops and partial delivery return to production', () => {
    expect(isValidOrderTransition('INSPECTED', 'IN_PRODUCTION')).toBe(true);
    expect(isValidOrderTransition('READY_FOR_INSPECTION', 'IN_PRODUCTION')).toBe(true);
    expect(isValidOrderTransition('DELIVERED', 'IN_PRODUCTION')).toBe(true);
    expect(isReworkTransition('INSPECTED', 'IN_PRODUCTION')).toBe(true);
    expect(isReworkTransition('DRAFT', 'SENT')).toBe(false);
  });

  it('enforces role-based transition permissions', () => {
    // Subcontractor can accept/refuse SENT orders, start production, and mark ready for inspection
    expect(canRoleTransitionOrder('SUBCONTRACTOR', 'SENT', 'ACCEPTED')).toBe(true);
    expect(canRoleTransitionOrder('SUBCONTRACTOR', 'SENT', 'REFUSED')).toBe(true);
    expect(canRoleTransitionOrder('SUBCONTRACTOR', 'IN_PRODUCTION', 'READY_FOR_INSPECTION')).toBe(true);
    // Subcontractor cannot invoice or cancel orders
    expect(canRoleTransitionOrder('SUBCONTRACTOR', 'DELIVERED', 'INVOICED')).toBe(false);
    expect(canRoleTransitionOrder('SUBCONTRACTOR', 'SENT', 'CANCELLED')).toBe(false);

    // Quality controller can inspect or send back to production
    expect(canRoleTransitionOrder('QUALITY_CONTROLLER', 'READY_FOR_INSPECTION', 'INSPECTED')).toBe(true);
    expect(canRoleTransitionOrder('QUALITY_CONTROLLER', 'READY_FOR_INSPECTION', 'IN_PRODUCTION')).toBe(true);
    expect(canRoleTransitionOrder('QUALITY_CONTROLLER', 'INVOICED', 'PAID')).toBe(false);

    // Accountant handles invoicing & payment
    expect(canRoleTransitionOrder('ACCOUNTANT', 'DELIVERED', 'INVOICED')).toBe(true);
    expect(canRoleTransitionOrder('ACCOUNTANT', 'INVOICED', 'PAID')).toBe(true);
    expect(canRoleTransitionOrder('ACCOUNTANT', 'DRAFT', 'SENT')).toBe(false);

    // Admin can execute any valid transition
    expect(getAllowedNextStatuses('ADMIN', 'DRAFT')).toEqual(['SENT', 'CANCELLED']);
  });
});
