import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { semProgress, allSemProgress, normalizeSeat } from '../../src/lib/resultsHelpers';

const strip = (src: string) =>
  src
    .split('\n')
    .filter(l => !/^\s*import\s/.test(l))
    .join('\n');

describe('results tab shows no GPA or CGPA', () => {
  it.each(['src/components/ResultsPortal.tsx', 'src/components/StudentResultCard.tsx'])('%s', file => {
    const src = strip(readFileSync(resolve(__dirname, '../../', file), 'utf8'));
    expect(src).not.toMatch(/c?gpa/i);
    expect(src).not.toMatch(/grade ?point/i);
    expect(src).not.toMatch(/TentativeCGPA/);
  });
});

describe('syllabus outlines are gone', () => {
  it('Calculator has no syllabus UI', () => {
    const src = readFileSync(resolve(__dirname, '../../src/components/Calculator.tsx'), 'utf8');
    expect(src).not.toMatch(/syllabus/i);
    expect(src).not.toMatch(/Semester5Modal/);
  });
});

describe('announcement progress', () => {
  it('counts announced marks per semester and ignores placeholders', () => {
    const student = { cs452: 80, cs454: 'Results Unannounced', cs456: '66', cs351: 90 };
    expect(semProgress(student, 4)).toEqual({ sem: 4, announced: 2, total: 6, complete: false });
    expect(semProgress(student, 1).announced).toBe(1);
    expect(semProgress(null, 2).announced).toBe(0);
  });
  it('reports every database semester', () => {
    expect(allSemProgress({}).map(p => p.sem)).toEqual([1, 2, 3, 4]);
  });
  it('normalizes seat numbers', () => {
    expect(normalizeSeat(' b24110006001 ')).toBe('B24110006001');
    expect(normalizeSeat(undefined)).toBe('');
  });
});
