import { describe, it, expect } from 'vitest';
import { SEM1_COURSES, SEM2_COURSES } from '../../src/lib/utils';
import { computeSemStats, computeCumulativeSummary } from '../../src/lib/transcriptGenerator';

describe('Academic Transcript Statistics (computeSemStats)', () => {
  it('should compute exact 4.00 GPA when all marks are 85+', () => {
    const perfectStudent = {
      cs351: 90, // 4 cr * 4.0 = 16
      cs353: 88, // 3 cr * 4.0 = 12
      cs355: 86, // 3 cr * 4.0 = 12
      cs357: 92, // 3 cr * 4.0 = 12
      cs359: 85, // 3 cr * 4.0 = 12
      cs361: 89, // 2 cr * 4.0 = 8
    };
    const stats = computeSemStats(SEM1_COURSES, perfectStudent);
    expect(stats.totalCr).toBe(18);
    expect(stats.earnedCr).toBe(18);
    expect(stats.totalQP).toBe(72);
    expect(stats.gpa).toBe(4.0);
    expect(stats.passedCount).toBe(6);
    expect(stats.failedCount).toBe(0);
    expect(stats.pendingCount).toBe(0);
    expect(stats.hasAll).toBe(true);
    expect(stats.hasAny).toBe(true);
  });

  it('should compute correct weighted GPA for mixed marks', () => {
    const student = {
      cs351: 85, // 4 cr * 4.0 = 16.0
      cs353: 80, // 3 cr * 3.8 = 11.4
      cs355: 75, // 3 cr * 3.4 = 10.2
      cs357: 71, // 3 cr * 3.0 = 9.0
      cs359: 68, // 3 cr * 2.8 = 8.4
      cs361: 64, // 2 cr * 2.4 = 4.8
    };
    const stats = computeSemStats(SEM1_COURSES, student);
    expect(stats.totalCr).toBe(18);
    expect(stats.totalQP).toBeCloseTo(59.8, 4);
    expect(stats.gpa).toBeCloseTo(3.322, 2);
    expect(stats.hasAll).toBe(true);
  });

  it('should handle unannounced or missing subjects without failing', () => {
    const studentWithMissing = {
      cs352: 85, // 4 cr * 4.0 = 16.0
      cs354: 'Results Unannounced',
      cs356: null,
      cs358: 80, // 3 cr * 3.8 = 11.4
      cs360: '',
      cs362: 75, // 2 cr * 3.4 = 6.8
    };
    const stats = computeSemStats(SEM2_COURSES, studentWithMissing);
    expect(stats.totalCr).toBe(9); // 4 + 3 + 2
    expect(stats.earnedCr).toBe(9);
    expect(stats.totalQP).toBeCloseTo(34.2, 4);
    expect(stats.gpa).toBeCloseTo(3.8, 1);
    expect(stats.passedCount).toBe(3);
    expect(stats.pendingCount).toBe(3);
    expect(stats.hasAll).toBe(false);
    expect(stats.hasAny).toBe(true);
  });

  it('should count failing marks in attempted credits but not earned credits', () => {
    const studentWithFail = {
      cs351: 40, // 4 cr * 0.0 = 0 (fail)
      cs353: 75, // 3 cr * 3.4 = 10.2 (pass)
    };
    const stats = computeSemStats(SEM1_COURSES, studentWithFail);
    expect(stats.attemptedCr).toBe(7);
    expect(stats.earnedCr).toBe(3);
    expect(stats.passedCount).toBe(1);
    expect(stats.failedCount).toBe(1);
    expect(stats.pendingCount).toBe(4);
    expect(stats.gpa).toBeCloseTo(10.2 / 7, 4);
  });

  it('should ignore out-of-range marks (<0 or >100) and booleans', () => {
    const stats = computeSemStats(SEM1_COURSES, {
      cs351: -5,
      cs353: 150,
      cs355: true,
      cs357: 80,
    });
    expect(stats.totalCr).toBe(3);
    expect(stats.passedCount).toBe(1);
    expect(stats.pendingCount).toBe(5);
    expect(stats.gpa).toBeCloseTo(3.8, 2);
  });

  it('should return null GPA when student has no completed marks', () => {
    const stats = computeSemStats(SEM1_COURSES, {});
    expect(stats.totalCr).toBe(0);
    expect(stats.totalQP).toBe(0);
    expect(stats.gpa).toBeNull();
    expect(stats.hasAll).toBe(false);
    expect(stats.hasAny).toBe(false);
  });
});

describe('Cumulative Transcript Summary (computeCumulativeSummary)', () => {
  it('should aggregate across semesters and detect optional Sem 5', () => {
    const student = {
      cs351: 85,
      cs352: 80,
      cs454: 64,
      cs551: 78,
    };
    const summary = computeCumulativeSummary(student);
    expect(summary.includeSem5).toBe(true);
    expect(summary.passedCount).toBe(4);
    expect(summary.failedCount).toBe(0);
    expect(summary.attemptedCr).toBe(4 + 4 + 3 + 3);
    expect(summary.earnedCr).toBe(14);
    expect(summary.cgpa).not.toBeNull();
  });

  it('should exclude Sem 5 when no Sem 5 marks exist', () => {
    const summary = computeCumulativeSummary({ cs351: 85 });
    expect(summary.includeSem5).toBe(false);
    expect(summary.passedCount).toBe(1);
  });
});
