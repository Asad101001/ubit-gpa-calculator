import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  getGradePoint,
  getLetterGrade,
  getMarkPdfColor,
  SEM1_COURSES,
  SEM2_COURSES,
  SEM3_COURSES,
  SEM4_COURSES,
  SEM5_COURSES,
} from './utils';
import { cumulativeStats } from './gpa';

const SITE_URL = 'ubit-results-28.vercel.app';

export interface CourseEntry {
  code: string;
  id: string;
  name: string;
  credits: number;
  type: string;
  instructor: string;
  subInstructor?: string;
}

export interface SemCourseRow {
  sub: CourseEntry;
  marks: number | null;
  gp: number | null;
  qp: number | null;
  grade: string | null;
}

export interface SemStats {
  rows: SemCourseRow[];
  totalQP: number;
  totalCr: number;
  earnedCr: number;
  attemptedCr: number;
  gpa: number | null;
  passedCount: number;
  failedCount: number;
  pendingCount: number;
  hasAny: boolean;
  hasAll: boolean;
}

export interface CumulativeSummary {
  totalQP: number;
  attemptedCr: number;
  earnedCr: number;
  cgpa: number | null;
  passedCount: number;
  failedCount: number;
  pendingCount: number;
  completeSems: number;
  inProgressSem: number | null;
  includeSem5: boolean;
  statusLabel: string;
}

export const GRADING_SCALE_LEGEND: { grade: string; range: string; gp: string }[] = [
  { grade: 'A+', range: '85-100', gp: '4.0' },
  { grade: 'A-', range: '80-84', gp: '3.8' },
  { grade: 'B+', range: '75-79', gp: '3.4' },
  { grade: 'B', range: '71-74', gp: '3.0' },
  { grade: 'B-', range: '68-70', gp: '2.8' },
  { grade: 'C+', range: '64-67', gp: '2.4' },
  { grade: 'C', range: '61-63', gp: '2.0' },
  { grade: 'D+', range: '57-60', gp: '1.8' },
  { grade: 'D', range: '50-56', gp: '1.0-1.4' },
  { grade: 'F', range: '<50', gp: '0.0' },
];

const parseRawMark = (raw: unknown): number | null => {
  if (raw === undefined || raw === null || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  return num;
};

/**
 * Pure ASCII / WinAnsi-safe sanitizer for jsPDF built-in Helvetica.
 * Prevents mojibake from unsupported Unicode glyphs (warning triangles, smart dashes, bullets).
 */
const pdfSafe = (value: unknown): string =>
  String(value ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '|')
    .replace(/\u00B7/g, '|')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');

export function computeSemStats(courses: CourseEntry[], student: Record<string, any>): SemStats {
  let totalQP = 0;
  let totalCr = 0;
  let earnedCr = 0;
  let passedCount = 0;
  let failedCount = 0;
  let pendingCount = 0;
  let hasAny = false;
  let hasAll = true;

  const rows: SemCourseRow[] = courses.map(sub => {
    const marks = parseRawMark(student[sub.id]);
    const gp = marks !== null ? getGradePoint(marks) : null;
    const qp = marks !== null && gp !== null ? gp * sub.credits : null;
    const grade = marks !== null ? getLetterGrade(marks) : null;

    if (marks !== null && gp !== null && qp !== null) {
      totalQP += qp;
      totalCr += sub.credits;
      hasAny = true;
      if (marks >= 50) {
        earnedCr += sub.credits;
        passedCount += 1;
      } else {
        failedCount += 1;
      }
    } else {
      hasAll = false;
      pendingCount += 1;
    }

    return { sub, marks, gp, qp, grade };
  });

  const gpa = totalCr > 0 ? totalQP / totalCr : null;
  return {
    rows,
    totalQP,
    totalCr,
    earnedCr,
    attemptedCr: totalCr,
    gpa,
    passedCount,
    failedCount,
    pendingCount,
    hasAny,
    hasAll,
  };
}

export function computeCumulativeSummary(student: Record<string, any>): CumulativeSummary {
  const sem5Stats = computeSemStats(SEM5_COURSES, student);
  const includeSem5 = sem5Stats.hasAny;

  const semesters: { sem: number; courses: CourseEntry[] }[] = [
    { sem: 1, courses: SEM1_COURSES },
    { sem: 2, courses: SEM2_COURSES },
    { sem: 3, courses: SEM3_COURSES },
    { sem: 4, courses: SEM4_COURSES },
  ];
  if (includeSem5) {
    semesters.push({ sem: 5, courses: SEM5_COURSES });
  }

  let totalQP = 0;
  let attemptedCr = 0;
  let earnedCr = 0;
  let passedCount = 0;
  let failedCount = 0;
  let pendingCount = 0;
  let completeSems = 0;
  let inProgressSem: number | null = null;

  for (const { sem, courses } of semesters) {
    const stats = computeSemStats(courses, student);
    totalQP += stats.totalQP;
    attemptedCr += stats.attemptedCr;
    earnedCr += stats.earnedCr;
    passedCount += stats.passedCount;
    failedCount += stats.failedCount;
    pendingCount += stats.pendingCount;

    if (stats.hasAll) {
      completeSems += 1;
    } else if (stats.hasAny && inProgressSem === null) {
      inProgressSem = sem;
    }
  }

  const cum = cumulativeStats(student);
  const cgpa = attemptedCr > 0 ? totalQP / attemptedCr : null;
  const completedUpTo = cum.partialSem === null ? cum.latestStartedSem : Math.max(0, cum.partialSem - 1);

  const parts: string[] = [];
  if (completedUpTo > 0) {
    parts.push(completedUpTo === 1 ? 'Sem 1 Complete' : `Sem 1-${completedUpTo} Complete`);
  }
  if (inProgressSem !== null) {
    parts.push(`Sem ${inProgressSem} In Progress`);
  } else if (cum.partialSem !== null) {
    parts.push(`Sem ${cum.partialSem} In Progress`);
  }
  if (parts.length === 0) {
    parts.push('No marks recorded');
  }

  return {
    totalQP,
    attemptedCr,
    earnedCr,
    cgpa,
    passedCount,
    failedCount,
    pendingCount,
    completeSems,
    inProgressSem: inProgressSem ?? cum.partialSem,
    includeSem5,
    statusLabel: parts.join(' | '),
  };
}

export function generateTranscriptPDF(student: Record<string, any>): void {
  // A4 portrait dimensions: 210mm x 297mm
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentW = pageW - margin * 2; // 186mm

  const summary = computeCumulativeSummary(student);
  const compact = summary.includeSem5;

  // Palette (clean, ink-friendly academic aesthetic)
  const CRIMSON: [number, number, number] = [128, 22, 24];
  const GOLD: [number, number, number] = [217, 159, 0];
  const INK: [number, number, number] = [18, 20, 24];
  const MUTED: [number, number, number] = [95, 100, 110];
  const BORDER: [number, number, number] = [214, 218, 224];
  const SURFACE: [number, number, number] = [247, 248, 250];

  // Subtle diagonal watermark (behind tables)
  doc.saveGraphicsState();
  doc.setTextColor(240, 241, 244);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(54);
  doc.text('UNOFFICIAL', pageW / 2, pageH / 2 + 12, { align: 'center', angle: 34 });
  doc.restoreGraphicsState();

  // ── 1. HEADER BAND (Crisp top crimson & gold rules, light background) ───
  doc.setFillColor(...CRIMSON);
  doc.rect(0, 0, pageW, 2.8, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 2.8, pageW, 0.8, 'F');

  const issuedDate = new Date().toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  // Left: Institution & Title
  doc.setTextColor(...CRIMSON);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('UNIVERSITY OF KARACHI', margin, 10.5);

  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.text('Academic Transcript', margin, 17);

  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('Umaer Basha Institute of Information Technology (UBIT) | Dept. of Computer Science', margin, 21.8);

  // Right: Document metadata
  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('UNOFFICIAL RECORD', pageW - margin, 10.5, { align: 'right' });

  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text('Program: BS Computer Science', pageW - margin, 15.2, { align: 'right' });
  doc.text('Batch: 2024-28', pageW - margin, 18.7, { align: 'right' });
  doc.text(pdfSafe(`Issued: ${issuedDate}`), pageW - margin, 22.2, { align: 'right' });

  // Header divider line
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  doc.line(margin, 25, pageW - margin, 25);

  // ── 2. STUDENT INFORMATION CARD ─────────────────────────────────────────
  let y = 28;
  const infoH = compact ? 11.5 : 13.5;

  doc.setFillColor(...SURFACE);
  doc.rect(margin, y, contentW, infoH, 'F');
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.rect(margin, y, contentW, infoH, 'S');
  // Left crimson accent bar
  doc.setFillColor(...CRIMSON);
  doc.rect(margin, y, 1.6, infoH, 'F');

  const nameRaw = pdfSafe(student['Name'] || 'Student').trim();
  const nameStr = nameRaw.length > 42 ? `${nameRaw.slice(0, 40)}...` : nameRaw;
  const seatStr = pdfSafe(student['Seat No'] || '-');

  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.text('STUDENT NAME', margin + 4.2, y + 4);
  doc.text('SEAT NUMBER', pageW - margin - 4, y + 4, { align: 'right' });

  doc.setTextColor(...INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(compact ? 10 : 11.2);
  doc.text(nameStr, margin + 4.2, y + (compact ? 9 : 10));

  doc.setFont('courier', 'bold');
  doc.setFontSize(compact ? 9.5 : 10.2);
  doc.text(seatStr, pageW - margin - 4, y + (compact ? 9 : 10), { align: 'right' });

  y += infoH + (compact ? 2.5 : 3.2);

  // ── 3. EXECUTIVE SUMMARY KPI STRIP (4 EQUAL CELLS) ──────────────────────
  const kpiH = compact ? 11.5 : 13.5;
  const kpiW = contentW / 4;
  const cgpaText = summary.cgpa !== null ? summary.cgpa.toFixed(3) : '-';
  const creditsText = `${summary.earnedCr} / ${summary.attemptedCr} Cr`;
  const coursesText = `${summary.passedCount} Pass | ${summary.failedCount} Fail`;
  const statusShort = summary.pendingCount > 0 ? `${summary.pendingCount} Pending` : 'All Graded';

  const kpis: { label: string; value: string; sub: string; accent?: boolean }[] = [
    { label: 'CUMULATIVE GPA', value: cgpaText, sub: `QP: ${summary.totalQP.toFixed(1)}`, accent: true },
    { label: 'CREDITS EARNED', value: creditsText, sub: 'Passed / Attempted' },
    { label: 'COURSE STATUS', value: coursesText, sub: statusShort },
    { label: 'RECORD PROGRESS', value: `${summary.completeSems} Complete`, sub: summary.inProgressSem ? `Sem ${summary.inProgressSem} In Progress` : 'Up to date' },
  ];

  kpis.forEach((item, idx) => {
    const x = margin + idx * kpiW;
    if (item.accent) {
      doc.setFillColor(...CRIMSON);
      doc.rect(x, y, kpiW, kpiH, 'F');
    } else {
      doc.setFillColor(255, 255, 255);
      doc.rect(x, y, kpiW, kpiH, 'F');
    }
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.rect(x, y, kpiW, kpiH, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.7);
    doc.setTextColor(...(item.accent ? ([255, 220, 220] as [number, number, number]) : MUTED));
    doc.text(item.label, x + 3, y + 3.6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(compact ? 9.2 : 10.4);
    doc.setTextColor(...(item.accent ? ([255, 255, 255] as [number, number, number]) : INK));
    doc.text(pdfSafe(item.value), x + 3, y + (compact ? 8 : 8.9));

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.8);
    doc.setTextColor(...(item.accent ? ([245, 230, 230] as [number, number, number]) : MUTED));
    doc.text(pdfSafe(item.sub), x + 3, y + (compact ? 10.4 : 12));
  });

  y += kpiH + (compact ? 3 : 4.2);

  // ── 4. SEMESTER TABLES ──────────────────────────────────────────────────
  const semConfigs: { label: string; courses: CourseEntry[]; color: [number, number, number] }[] = [
    { label: 'SEMESTER 1', courses: SEM1_COURSES, color: [2, 132, 199] },
    { label: 'SEMESTER 2', courses: SEM2_COURSES, color: [22, 163, 74] },
    { label: 'SEMESTER 3', courses: SEM3_COURSES, color: [124, 58, 237] },
    { label: 'SEMESTER 4', courses: SEM4_COURSES, color: [217, 119, 6] },
  ];
  if (summary.includeSem5) {
    semConfigs.push({ label: 'SEMESTER 5', courses: SEM5_COURSES, color: [37, 99, 235] });
  }

  semConfigs.forEach(({ label, courses, color }) => {
    const stats = computeSemStats(courses, student);
    const gpaText = stats.gpa !== null ? `SGPA: ${stats.gpa.toFixed(2)}` : 'Pending';
    const semTag = stats.hasAll ? 'Complete' : stats.hasAny ? 'In Progress' : 'Pending';

    // Semester header bar
    const headerH = compact ? 5.2 : 6;
    doc.setFillColor(...SURFACE);
    doc.rect(margin, y, contentW, headerH, 'F');
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.rect(margin, y, contentW, headerH, 'S');
    // Left semester color strip
    doc.setFillColor(...color);
    doc.rect(margin, y, 2, headerH, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(compact ? 7 : 7.6);
    doc.setTextColor(...INK);
    doc.text(label, margin + 4.2, y + (compact ? 3.5 : 4.1));

    // Status tag beside semester label
    const labelW = doc.getTextWidth(label);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(compact ? 6.2 : 6.6);
    doc.setTextColor(...MUTED);
    doc.text(`(${semTag})`, margin + 6 + labelW, y + (compact ? 3.5 : 4.1));

    // Right-aligned dynamic-width SGPA badge
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(compact ? 6.4 : 6.9);
    const badgeW = Math.max(20, doc.getTextWidth(gpaText) + 5.5);
    const badgeH = compact ? 3.8 : 4.2;
    const badgeX = pageW - margin - badgeW - 1.2;
    const badgeY = y + (headerH - badgeH) / 2;
    doc.setFillColor(...(stats.gpa !== null ? color : ([120, 126, 136] as [number, number, number])));
    doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 0.8, 0.8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text(gpaText, badgeX + badgeW / 2, badgeY + badgeH - 1.15, { align: 'center' });

    y += headerH;

    const tableBody = stats.rows.map(({ sub, marks, gp, grade }) => {
      const hasMarks = marks !== null;
      const instructor = sub.subInstructor ? `${sub.instructor} (${sub.subInstructor})` : sub.instructor;
      return [
        pdfSafe(sub.code),
        pdfSafe(sub.name),
        String(sub.credits),
        hasMarks ? String(marks) : '-',
        hasMarks && grade ? grade : '-',
        hasMarks && gp !== null ? gp.toFixed(1) : '-',
        pdfSafe(instructor),
      ];
    });

    const semTotalCredits = courses.reduce((sum, c) => sum + c.credits, 0);
    const tableFoot = [[
      '',
      stats.hasAny
        ? `Semester Summary: ${stats.passedCount} passed${stats.failedCount > 0 ? `, ${stats.failedCount} failed` : ''}${stats.pendingCount > 0 ? `, ${stats.pendingCount} pending` : ''}`
        : 'Results not yet announced',
      `${stats.totalCr}/${semTotalCredits}`,
      '',
      '',
      stats.totalCr > 0 ? stats.totalQP.toFixed(1) : '-',
      stats.gpa !== null ? `SGPA ${stats.gpa.toFixed(2)}` : 'Pending',
    ]];

    autoTable(doc, {
      startY: y,
      head: [['Code', 'Course Title', 'Cr', 'Marks', 'Grade', 'GP', 'Instructor']],
      body: tableBody,
      foot: tableFoot,
      showFoot: 'lastPage',
      margin: { left: margin, right: margin },
      tableWidth: contentW,
      theme: 'grid',
      styles: {
        fontSize: compact ? 6.2 : 6.9,
        cellPadding: compact ? 0.9 : 1.3,
        font: 'helvetica',
        textColor: INK,
        lineColor: BORDER,
        lineWidth: 0.15,
        valign: 'middle',
      },
      headStyles: {
        fillColor: [242, 243, 245],
        textColor: [60, 64, 72],
        fontStyle: 'bold',
        fontSize: compact ? 6.1 : 6.6,
        lineColor: BORDER,
        lineWidth: 0.2,
      },
      footStyles: {
        fillColor: [250, 250, 252],
        textColor: [60, 64, 72],
        fontStyle: 'bold',
        fontSize: compact ? 5.9 : 6.4,
        lineColor: BORDER,
        lineWidth: 0.2,
      },
      alternateRowStyles: { fillColor: [252, 252, 253] },
      columnStyles: {
        0: { cellWidth: 17, fontStyle: 'bold' },
        1: { cellWidth: 68 },
        2: { cellWidth: 10, halign: 'center' },
        3: { cellWidth: 13, halign: 'center', fontStyle: 'bold' },
        4: { cellWidth: 13, halign: 'center', fontStyle: 'bold' },
        5: { cellWidth: 12, halign: 'center' },
        6: { cellWidth: 53, fontSize: compact ? 5.7 : 6.2, textColor: MUTED },
      },
      didParseCell(data) {
        if (data.section === 'foot' && (data.column.index === 2 || data.column.index === 5)) {
          data.cell.styles.halign = 'center';
        }
        if (data.section === 'foot' && data.column.index === 6) {
          data.cell.styles.halign = 'right';
          data.cell.styles.textColor = INK;
        }
        if (data.section === 'body') {
          if (data.column.index === 3) {
            const rawVal = String(data.cell.raw ?? '');
            const val = Number(rawVal);
            if (rawVal !== '-' && !Number.isNaN(val)) {
              data.cell.styles.textColor = getMarkPdfColor(val);
            } else {
              data.cell.styles.textColor = [150, 155, 165];
              data.cell.styles.fontStyle = 'italic';
            }
          }
          if (data.column.index === 4) {
            const gradeVal = String(data.cell.raw ?? '');
            if (gradeVal === 'A+' || gradeVal === 'A-') {
              data.cell.styles.textColor = [16, 150, 105];
            } else if (gradeVal === 'F') {
              data.cell.styles.textColor = [200, 28, 30];
            } else if (gradeVal === '-') {
              data.cell.styles.textColor = [150, 155, 165];
            }
          }
        }
      },
    });

    y = (doc as any).lastAutoTable.finalY + (compact ? 2.4 : 4);
  });

  // ── 5. GRADING SCALE REFERENCE STRIP ────────────────────────────────────
  const footerLineY = 281.5;
  const legendH = 10.5;
  const legendY = Math.min(Math.max(y + 1, 250), footerLineY - legendH - 3.5);

  if (y <= footerLineY - legendH - 2) {
    doc.setFillColor(...SURFACE);
    doc.rect(margin, legendY, contentW, legendH, 'F');
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.2);
    doc.rect(margin, legendY, contentW, legendH, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.7);
    doc.setTextColor(...MUTED);
    doc.text('GRADING SCALE REFERENCE (MARKS -> GRADE POINT)', margin + 3, legendY + 3.4);

    const cellW = (contentW - 6) / GRADING_SCALE_LEGEND.length;
    GRADING_SCALE_LEGEND.forEach((item, i) => {
      const lx = margin + 3 + i * cellW;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(...(item.grade === 'F' ? ([200, 28, 30] as [number, number, number]) : item.grade === 'A+' ? ([16, 150, 105] as [number, number, number]) : INK));
      doc.text(item.grade, lx, legendY + 6.9);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.3);
      doc.setTextColor(...MUTED);
      doc.text(`${item.range} (${item.gp})`, lx, legendY + 9.3);
    });
  }

  // ── 6. FOOTER ───────────────────────────────────────────────────────────
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.line(margin, footerLineY, pageW - margin, footerLineY);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.1);
  doc.setTextColor(...MUTED);
  doc.text(
    'NOTE: Unofficial student-generated academic transcript. Verify all marks and GPA against official University of Karachi records.',
    margin,
    footerLineY + 4
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.1);
  doc.text(
    `${SITE_URL} | DCS Umaer Basha Institute of Information Technology | University of Karachi`,
    margin,
    footerLineY + 7.8
  );
  doc.setFont('helvetica', 'bold');
  doc.text('Page 1 of 1', pageW - margin, footerLineY + 7.8, { align: 'right' });

  // ── 7. GUARANTEE SINGLE PAGE ────────────────────────────────────────────
  while (doc.getNumberOfPages() > 1) {
    doc.deletePage(doc.getNumberOfPages());
  }

  const safeName = pdfSafe(student['Name'] || 'Student').trim().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Student';
  const safeSeat = pdfSafe(student['Seat No'] || 'Record').trim().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Record';
  doc.save(`Transcript_${safeName}_${safeSeat}.pdf`);
}
