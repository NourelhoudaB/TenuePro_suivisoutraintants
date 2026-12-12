import { describe, it, expect } from 'vitest';
import { calculateSubcontractorScore, getAqlSampleRecommendation } from '../scoring';

describe('Subcontractor Score Calculation', () => {
  it('returns neutral 80 score when there are no orders or inspections', () => {
    const res = calculateSubcontractorScore([], []);
    expect(res.overallScore).toBe(80);
    expect(res.qualityScore).toBe(80);
    expect(res.deliveryScore).toBe(80);
  });

  it('awards high score for on-time deliveries and clean AQL inspections', () => {
    const deadline = new Date('2026-06-15');
    const completedEarly = new Date('2026-06-13');
    const res = calculateSubcontractorScore(
      [
        { status: 'DELIVERED', deadline, completedAt: completedEarly, reworkCount: 0 },
        { status: 'PAID', deadline, completedAt: completedEarly, reworkCount: 0 },
      ],
      [
        { decision: 'ACCEPTED', sampleSize: 32, criticalDefects: 0, majorDefects: 0, minorDefects: 0 },
      ]
    );
    expect(res.overallScore).toBe(100);
    expect(res.onTimeRate).toBe(100);
    expect(res.defectRate).toBe(0);
  });

  it('penalizes late deliveries, reworks, and rejected quality inspections', () => {
    const deadline = new Date('2026-06-01');
    const completedLate = new Date('2026-06-10'); // 9 days late
    const res = calculateSubcontractorScore(
      [
        { status: 'DELIVERED', deadline, completedAt: completedLate, reworkCount: 2 },
      ],
      [
        { decision: 'REJECTED', sampleSize: 20, criticalDefects: 2, majorDefects: 4, minorDefects: 2 },
      ]
    );
    expect(res.overallScore).toBeLessThan(40);
    expect(res.qualityScore).toBeLessThan(30);
    expect(res.deliveryScore).toBeLessThan(20);
  });

  it('computes ISO 2859-1 AQL 2.5 sample recommendations accurately', () => {
    expect(getAqlSampleRecommendation(50)).toEqual({ sampleSize: 8, maxAllowedMajor: 0 });
    expect(getAqlSampleRecommendation(200)).toEqual({ sampleSize: 32, maxAllowedMajor: 2 });
    expect(getAqlSampleRecommendation(500)).toEqual({ sampleSize: 50, maxAllowedMajor: 3 });
  });
});
