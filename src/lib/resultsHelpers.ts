import { DB_COURSES, DB_SEMESTERS } from './utils';
import { parseMark } from './gpa';

export const UNANNOUNCED = 'Results Unannounced';

export interface SemProgress {
  sem: number;
  announced: number;
  total: number;
  complete: boolean;
}

export const semProgress = (student: Record<string, unknown> | null, sem: number): SemProgress => {
  const courses = DB_COURSES.filter(c => c.sem === sem);
  const announced = student ? courses.filter(c => parseMark(student[c.id]) !== null).length : 0;
  return { sem, announced, total: courses.length, complete: courses.length > 0 && announced === courses.length };
};

export const allSemProgress = (student: Record<string, unknown> | null): SemProgress[] =>
  DB_SEMESTERS.map(({ sem }) => semProgress(student, sem));

export const normalizeSeat = (v: unknown): string => String(v ?? '').toUpperCase().trim();

export const semLabel = (sem: number): string => `Semester ${sem}`;

export interface StudentRow {
  'Seat No': string;
  Name: string;
  is_hidden?: boolean;
  [courseId: string]: unknown;
}
