import type { InspectionDecision, OrderStatus } from '@prisma/client';

export interface ScoreOrderInput {
  status: OrderStatus;
  deadline: Date;
  completedAt: Date | null;
  reworkCount: number;
}

export interface ScoreInspectionInput {
  decision: InspectionDecision;
  sampleSize: number;
  criticalDefects: number;
  majorDefects: number;
  minorDefects: number;
}

export interface SubcontractorScoreResult {
  overallScore: number;
  qualityScore: number;
  deliveryScore: number;
  onTimeRate: number;
  defectRate: number;
}

/**
 * Pure function to calculate a subcontractor's performance score (0 - 100).
 *
 * Weighting:
 * - Quality score: 55% (based on inspection decisions & weighted defect rate)
 * - Delivery score: 45% (based on on-time completion & rework penalties)
 *
 * If no inspections or completed orders exist yet, defaults to neutral 80.
 */
export function calculateSubcontractorScore(
  orders: ScoreOrderInput[],
  inspections: ScoreInspectionInput[]
): SubcontractorScoreResult {
  // 1. Quality Score (0 - 100)
  let qualityScore = 80;
  let defectRate = 0;

  if (inspections.length > 0) {
    let totalSample = 0;
    let totalWeightedDefects = 0;
    let decisionPoints = 0;

    for (const insp of inspections) {
      totalSample += Math.max(insp.sampleSize, 1);
      totalWeightedDefects +=
        insp.criticalDefects * 3 + insp.majorDefects * 1.5 + insp.minorDefects * 0.5;

      if (insp.decision === 'ACCEPTED') decisionPoints += 100;
      else if (insp.decision === 'REWORK') decisionPoints += 55;
      else decisionPoints += 10; // REJECTED
    }

    const avgDecisionScore = decisionPoints / inspections.length;
    defectRate = totalSample > 0 ? Math.min(100, (totalWeightedDefects / totalSample) * 100) : 0;
    const defectPenalty = Math.min(40, defectRate * 1.5);
    qualityScore = Math.max(0, Math.min(100, avgDecisionScore - defectPenalty * 0.4));
  }

  // 2. Delivery Score (0 - 100)
  const completedStatuses: OrderStatus[] = ['DELIVERED', 'INVOICED', 'PAID'];
  const completedOrders = orders.filter((o) => completedStatuses.includes(o.status));
  let deliveryScore = 80;
  let onTimeRate = 100;

  if (completedOrders.length > 0) {
    let onTimeCount = 0;
    let totalDelayPenalty = 0;
    let totalReworks = 0;

    for (const order of completedOrders) {
      totalReworks += order.reworkCount;
      const doneDate = order.completedAt ?? new Date();
      if (doneDate.getTime() <= order.deadline.getTime()) {
        onTimeCount += 1;
      } else {
        const lateDays = Math.ceil(
          (doneDate.getTime() - order.deadline.getTime()) / (1000 * 60 * 60 * 24)
        );
        totalDelayPenalty += Math.min(25, lateDays * 3);
      }
    }

    onTimeRate = (onTimeCount / completedOrders.length) * 100;
    const avgDelayPenalty = totalDelayPenalty / completedOrders.length;
    const reworkPenalty = Math.min(20, (totalReworks / completedOrders.length) * 8);
    deliveryScore = Math.max(
      0,
      Math.min(100, onTimeRate - avgDelayPenalty * 0.5 - reworkPenalty)
    );
  } else {
    // Penalize currently late active orders even before completion
    const now = Date.now();
    const activeLate = orders.filter(
      (o) =>
        !['DRAFT', 'CANCELLED', 'REFUSED', 'DELIVERED', 'INVOICED', 'PAID'].includes(o.status) &&
        o.deadline.getTime() < now
    );
    if (activeLate.length > 0) {
      deliveryScore = Math.max(30, 80 - activeLate.length * 10);
      onTimeRate = Math.max(0, 100 - activeLate.length * 20);
    }
  }

  const overallScore = Math.round((qualityScore * 0.55 + deliveryScore * 0.45) * 10) / 10;

  return {
    overallScore,
    qualityScore: Math.round(qualityScore * 10) / 10,
    deliveryScore: Math.round(deliveryScore * 10) / 10,
    onTimeRate: Math.round(onTimeRate * 10) / 10,
    defectRate: Math.round(defectRate * 10) / 10,
  };
}

/**
 * ISO 2859-1 / ANSI ASQ Z1.4 General Inspection Level II AQL 2.5 simplified table
 */
export function getAqlSampleRecommendation(lotSize: number): {
  sampleSize: number;
  maxAllowedMajor: number;
} {
  if (lotSize <= 8) return { sampleSize: Math.min(lotSize, 2), maxAllowedMajor: 0 };
  if (lotSize <= 15) return { sampleSize: 3, maxAllowedMajor: 0 };
  if (lotSize <= 25) return { sampleSize: 5, maxAllowedMajor: 0 };
  if (lotSize <= 50) return { sampleSize: 8, maxAllowedMajor: 0 };
  if (lotSize <= 90) return { sampleSize: 13, maxAllowedMajor: 1 };
  if (lotSize <= 150) return { sampleSize: 20, maxAllowedMajor: 1 };
  if (lotSize <= 280) return { sampleSize: 32, maxAllowedMajor: 2 };
  if (lotSize <= 500) return { sampleSize: 50, maxAllowedMajor: 3 };
  if (lotSize <= 1200) return { sampleSize: 80, maxAllowedMajor: 5 };
  return { sampleSize: 125, maxAllowedMajor: 7 };
}
