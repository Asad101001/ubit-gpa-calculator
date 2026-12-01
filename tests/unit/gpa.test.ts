import { describe, it, expect } from 'vitest';
import {
  parseMark,
  semesterStats,
  cumulativeStats,
  latestDelta,
  categoryStats,
  projectPartial,
  requiredForTarget,
} from '../../src/lib/gpa';
import { VALID_DB_SUBJECTS, DB_COURSES } from '../../src/lib/utils';

const fill = (ids: string[], mark: number) => Object.fromEntries(ids.map(id => [id, mark]));
const S1 = ['cs351', 'cs353', 'cs355', 'cs357', 'cs359', 'cs361'];
const S2 = ['cs352', 'cs354', 'cs356', 'cs358', 'cs360', 'cs362'];
const S3 = ['cs451', 'cs453', 'cs455', 'cs457', 'cs459', 'cs461'];
const S4 = ['cs452', 'cs454', 'cs456', 'cs458', 'cs460', 'cs462'];

describe('catalog', () => {
  it('covers 24 DB courses across 4 semesters', () => {
    expect(DB_COURSES).toHaveLength(24);
    expect(VALID_DB_SUBJECTS.size).toBe(24);
    S4.forEach(id => expect(VALID_DB_SUBJECTS.has(id)).toBe(true));
  });
});

describe('parseMark', () => {
  it('treats placeholders and invalid values as pending', () => {
    expect(parseMark('Results Unannounced')).toBeNull();
    expect(parseMark(null)).toBeNull();
    expect(parseMark(undefined)).toBeNull();
    expect(parseMark('')).toBeNull();
    expect(parseMark(101)).toBeNull();
    expect(parseMark(-1)).toBeNull();
    expect(parseMark(true)).toBeNull();
  });
  it('parses numeric strings and zero', () => {
    expect(parseMark('72')).toBe(72);
    expect(parseMark(0)).toBe(0);
  });
});

describe('semesterStats', () => {
  it('returns null SGPA for an empty semester without dividing by zero', () => {
    const s = semesterStats({}, 4);
    expect(s.sgpa).toBeNull();
    expect(s.started).toBe(false);
    expect(s.pending).toBe(6);
  });
  it('computes credit-weighted SGPA, ignoring pending courses', () => {
    const s = semesterStats({ cs452: 85, cs454: 71 }, 4);
    expect(s.attemptedCredits).toBe(7);
    expect(s.sgpa).toBeCloseTo((4 * 4.0 + 3 * 3.0) / 7, 3);
    expect(s.complete).toBe(false);
    expect(s.pending).toBe(4);
  });
  it('counts failures and excludes them from earned credits', () => {
    const s = semesterStats({ cs452: 40, cs454: 90 }, 4);
    expect(s.failed).toBe(1);
    expect(s.earnedCredits).toBe(3);
    expect(s.attemptedCredits).toBe(7);
    expect(s.best?.course.id).toBe('cs454');
    expect(s.worst?.course.id).toBe('cs452');
  });
});

describe('cumulativeStats', () => {
  it('is final when every started semester is complete', () => {
    const m = { ...fill(S1, 80), ...fill(S2, 80), ...fill(S3, 80) };
    const c = cumulativeStats(m);
    expect(c.isFinal).toBe(true);
    expect(c.partialSem).toBeNull();
    expect(c.latestStartedSem).toBe(3);
    expect(c.trend).toHaveLength(3);
  });
  it('is tentative with a partial Sem 4 and reports it', () => {
    const m = { ...fill(S1, 80), ...fill(S2, 80), ...fill(S3, 80), cs452: 90, cs454: 70 };
    const c = cumulativeStats(m);
    expect(c.isFinal).toBe(false);
    expect(c.partialSem).toBe(4);
    expect(c.latestStartedSem).toBe(4);
    expect(c.missingCount).toBe(0);
  });
  it('counts missing courses in older semesters separately from the partial one', () => {
    const m = { ...fill(S1.slice(0, 4), 80), ...fill(S2, 80), cs452: 90 };
    const c = cumulativeStats(m);
    expect(c.isFinal).toBe(false);
    expect(c.partialSem).toBe(4);
    expect(c.missingCount).toBe(2 + 0 + 6);
  });
  it('computes CGPA over all credits, not as an average of SGPAs', () => {
    const m = { ...fill(S1, 85), ...fill(S4.slice(0, 1), 50) };
    const c = cumulativeStats(m);
    expect(c.cgpa).toBeCloseTo((18 * 4.0 + 4 * 1.0) / 22, 3);
    expect(c.attemptedCredits).toBe(22);
  });
  it('returns null CGPA and no trend with no marks', () => {
    const c = cumulativeStats(null);
    expect(c.cgpa).toBeNull();
    expect(c.trend).toEqual([]);
    expect(c.isFinal).toBe(false);
  });
  it('builds a cumulative trend that matches the running CGPA', () => {
    const m = { ...fill(S1, 85), ...fill(S2, 71) };
    const c = cumulativeStats(m);
    expect(c.trend[0]).toMatchObject({ sem: 1, sgpa: 4, cgpa: 4 });
    expect(c.trend[1].sgpa).toBe(3);
    expect(c.trend[1].cgpa).toBe(3.5);
  });
});

describe('latestDelta', () => {
  it('is null with fewer than two semesters', () => {
    expect(latestDelta([{ sem: 1, sgpa: 3, cgpa: 3, complete: true }])).toEqual({ sgpa: null, cgpa: null });
  });
  it('is the difference between the last two points', () => {
    const d = latestDelta([
      { sem: 3, sgpa: 3.2, cgpa: 3.1, complete: true },
      { sem: 4, sgpa: 3.5, cgpa: 3.2, complete: false },
    ]);
    expect(d.sgpa).toBeCloseTo(0.3, 2);
    expect(d.cgpa).toBeCloseTo(0.1, 3);
  });
});

describe('categoryStats', () => {
  it('groups credit-weighted grade points by course type, best first', () => {
    const m = { ...fill(S1, 85) };
    const cats = categoryStats(m);
    expect(cats.every(c => c.avgGp === 4)).toBe(true);
    expect(cats.map(c => c.type).sort()).toEqual(['Math', 'Programming', 'Soft Skills']);
  });
});

describe('projectPartial', () => {
  const base = { ...fill(S1, 80), ...fill(S2, 80), ...fill(S3, 80) };
  it('is null when no semester is partial', () => {
    expect(projectPartial(base)).toBeNull();
    expect(projectPartial(null)).toBeNull();
  });
  it('brackets the final CGPA between a bare pass and a full 4.0', () => {
    const m = { ...base, cs452: 85, cs454: 85, cs456: 85 };
    const p = projectPartial(m)!;
    expect(p.sem).toBe(4);
    expect(p.pendingCredits).toBe(8);
    expect(p.floorCgpa).toBeLessThan(p.currentCgpa);
    expect(p.ceilingCgpa).toBeGreaterThan(p.currentCgpa);
    const cum = cumulativeStats(m);
    expect(p.ceilingCgpa).toBeCloseTo((cum.qp + 8 * 4.0) / (cum.attemptedCredits + 8), 3);
    expect(p.floorCgpa).toBeCloseTo((cum.qp + 8 * 1.0) / (cum.attemptedCredits + 8), 3);
  });
});

describe('requiredForTarget', () => {
  const base = { ...fill(S1, 80), ...fill(S2, 80), ...fill(S3, 80) };
  const partial = { ...base, cs452: 85 };
  it('is null when there is nothing pending', () => {
    expect(requiredForTarget(base, 3.5)).toBeNull();
  });
  it('reports secured, needed, and impossible', () => {
    expect(requiredForTarget(partial, 1.0)).toEqual({ status: 'secured' });
    const needed = requiredForTarget(partial, 3.84);
    expect(needed?.status).toBe('needed');
    const impossible = requiredForTarget(partial, 3.9);
    expect(impossible?.status).toBe('impossible');
  });
  it('needed average grade point actually reaches the target', () => {
    const r = requiredForTarget(partial, 3.84);
    if (r?.status !== 'needed') throw new Error('expected needed');
    const cum = cumulativeStats(partial);
    const p = projectPartial(partial)!;
    const reached = (cum.qp + r.avgGp * p.pendingCredits) / (cum.attemptedCredits + p.pendingCredits);
    expect(reached).toBeCloseTo(3.84, 2);
  });
});
