import { DB_COURSES, DB_SEMESTERS, getGradePoint, type CatalogCourse } from './utils';

export type MarksRecord = Record<string, unknown>;

export const PASS_MARK = 50;
export const FLOOR_MARK = 50;
export const CEILING_MARK = 100;

export const parseMark = (raw: unknown): number | null => {
  if (raw === null || raw === undefined || raw === '' || typeof raw === 'boolean') return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
};

const round = (n: number, d = 3) => Number(n.toFixed(d));

export interface CourseResult {
  course: CatalogCourse;
  marks: number | null;
  gp: number | null;
  passed: boolean | null;
}

export interface SemesterStats {
  sem: number;
  total: number;
  graded: number;
  pending: number;
  complete: boolean;
  started: boolean;
  qp: number;
  attemptedCredits: number;
  earnedCredits: number;
  totalCredits: number;
  failed: number;
  sgpa: number | null;
  best: CourseResult | null;
  worst: CourseResult | null;
  results: CourseResult[];
}

export const courseResults = (marks: MarksRecord | null, sem: number): CourseResult[] =>
  DB_COURSES.filter(c => c.sem === sem).map(course => {
    const m = marks ? parseMark(marks[course.id]) : null;
    return {
      course,
      marks: m,
      gp: m === null ? null : getGradePoint(m),
      passed: m === null ? null : m >= PASS_MARK,
    };
  });

export const semesterStats = (marks: MarksRecord | null, sem: number): SemesterStats => {
  const results = courseResults(marks, sem);
  const graded = results.filter(r => r.marks !== null);
  const qp = graded.reduce((a, r) => a + (r.gp as number) * r.course.credits, 0);
  const attemptedCredits = graded.reduce((a, r) => a + r.course.credits, 0);
  const earnedCredits = graded.filter(r => r.passed).reduce((a, r) => a + r.course.credits, 0);
  const sorted = [...graded].sort((a, b) => (b.marks as number) - (a.marks as number));
  return {
    sem,
    total: results.length,
    graded: graded.length,
    pending: results.length - graded.length,
    complete: results.length > 0 && graded.length === results.length,
    started: graded.length > 0,
    qp,
    attemptedCredits,
    earnedCredits,
    totalCredits: results.reduce((a, r) => a + r.course.credits, 0),
    failed: graded.filter(r => !r.passed).length,
    sgpa: attemptedCredits > 0 ? round(qp / attemptedCredits) : null,
    best: sorted[0] ?? null,
    worst: sorted.length > 1 ? sorted[sorted.length - 1] : null,
    results,
  };
};

export interface TrendPoint {
  sem: number;
  sgpa: number;
  cgpa: number;
  complete: boolean;
}

export interface CumulativeStats {
  semesters: SemesterStats[];
  cgpa: number | null;
  qp: number;
  attemptedCredits: number;
  earnedCredits: number;
  failed: number;
  latestStartedSem: number;
  partialSem: number | null;
  missingCount: number;
  isFinal: boolean;
  trend: TrendPoint[];
}

export const cumulativeStats = (marks: MarksRecord | null): CumulativeStats => {
  const semesters = DB_SEMESTERS.map(({ sem }) => semesterStats(marks, sem));
  const startedSems = semesters.filter(s => s.started);
  const latestStartedSem = startedSems.length ? startedSems[startedSems.length - 1].sem : 0;
  const upto = semesters.filter(s => s.sem <= latestStartedSem);

  const qp = semesters.reduce((a, s) => a + s.qp, 0);
  const attemptedCredits = semesters.reduce((a, s) => a + s.attemptedCredits, 0);
  const earnedCredits = semesters.reduce((a, s) => a + s.earnedCredits, 0);
  const failed = semesters.reduce((a, s) => a + s.failed, 0);

  const latest = semesters.find(s => s.sem === latestStartedSem);
  const partialSem = latest && !latest.complete ? latest.sem : null;
  const missingCount = upto
    .filter(s => s.sem !== partialSem)
    .reduce((a, s) => a + s.pending, 0);
  const isFinal = latestStartedSem > 0 && upto.every(s => s.complete);

  let runQp = 0;
  let runCr = 0;
  const trend: TrendPoint[] = [];
  semesters.forEach(s => {
    runQp += s.qp;
    runCr += s.attemptedCredits;
    if (s.started && s.sgpa !== null && runCr > 0) {
      trend.push({ sem: s.sem, sgpa: s.sgpa, cgpa: round(runQp / runCr), complete: s.complete });
    }
  });

  return {
    semesters,
    cgpa: attemptedCredits > 0 ? round(qp / attemptedCredits) : null,
    qp,
    attemptedCredits,
    earnedCredits,
    failed,
    latestStartedSem,
    partialSem,
    missingCount,
    isFinal,
    trend,
  };
};

export interface Delta {
  sgpa: number | null;
  cgpa: number | null;
}

export const latestDelta = (trend: TrendPoint[]): Delta => {
  if (trend.length < 2) return { sgpa: null, cgpa: null };
  const a = trend[trend.length - 1];
  const b = trend[trend.length - 2];
  return { sgpa: round(a.sgpa - b.sgpa, 2), cgpa: round(a.cgpa - b.cgpa, 3) };
};

export interface CategoryStat {
  type: string;
  courses: number;
  credits: number;
  avgGp: number;
}

export const categoryStats = (marks: MarksRecord | null): CategoryStat[] => {
  const map = new Map<string, { qp: number; cr: number; n: number }>();
  DB_COURSES.forEach(c => {
    const m = marks ? parseMark(marks[c.id]) : null;
    if (m === null) return;
    const e = map.get(c.type) ?? { qp: 0, cr: 0, n: 0 };
    e.qp += getGradePoint(m) * c.credits;
    e.cr += c.credits;
    e.n += 1;
    map.set(c.type, e);
  });
  return [...map.entries()]
    .map(([type, e]) => ({ type, courses: e.n, credits: e.cr, avgGp: round(e.qp / e.cr, 2) }))
    .sort((a, b) => b.avgGp - a.avgGp);
};

export interface Projection {
  sem: number;
  pendingCourses: CourseResult[];
  pendingCredits: number;
  currentCgpa: number;
  floorCgpa: number;
  ceilingCgpa: number;
  currentSgpa: number | null;
  floorSgpa: number;
  ceilingSgpa: number;
}

export const projectPartial = (marks: MarksRecord | null): Projection | null => {
  const cum = cumulativeStats(marks);
  if (cum.partialSem === null || cum.cgpa === null) return null;
  const sem = cum.semesters.find(s => s.sem === cum.partialSem)!;
  const pendingCourses = sem.results.filter(r => r.marks === null);
  const pendingCredits = pendingCourses.reduce((a, r) => a + r.course.credits, 0);
  const pendingQp = (mark: number) =>
    pendingCourses.reduce((a, r) => a + getGradePoint(mark) * r.course.credits, 0);
  const cgpaWith = (mark: number) =>
    round((cum.qp + pendingQp(mark)) / (cum.attemptedCredits + pendingCredits));
  const sgpaWith = (mark: number) =>
    round((sem.qp + pendingQp(mark)) / (sem.attemptedCredits + pendingCredits), 2);
  return {
    sem: sem.sem,
    pendingCourses,
    pendingCredits,
    currentCgpa: cum.cgpa,
    floorCgpa: cgpaWith(FLOOR_MARK),
    ceilingCgpa: cgpaWith(CEILING_MARK),
    currentSgpa: sem.sgpa,
    floorSgpa: sgpaWith(FLOOR_MARK),
    ceilingSgpa: sgpaWith(CEILING_MARK),
  };
};

export type TargetNeed =
  | { status: 'secured' }
  | { status: 'impossible'; maxCgpa: number }
  | { status: 'needed'; avgGp: number };

export const requiredForTarget = (marks: MarksRecord | null, target: number): TargetNeed | null => {
  const p = projectPartial(marks);
  const cum = cumulativeStats(marks);
  if (!p || p.pendingCredits === 0) return null;
  const need = (target * (cum.attemptedCredits + p.pendingCredits) - cum.qp) / p.pendingCredits;
  if (need <= getGradePoint(FLOOR_MARK)) return { status: 'secured' };
  if (need > 4) return { status: 'impossible', maxCgpa: p.ceilingCgpa };
  return { status: 'needed', avgGp: round(need, 2) };
};

export const formatGpa = (n: number | null, digits = 2): string => (n === null ? '—' : n.toFixed(digits));
