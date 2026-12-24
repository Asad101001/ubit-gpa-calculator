import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Calculator, AlertTriangle, Send, Loader2, Edit3, Save, X, CheckCircle, XCircle, Lock, Share2 } from 'lucide-react';
import { toast } from 'react-hot-toast';

import { shareNative, shareWhatsApp, copyToClipboard } from '../lib/shareUtils';
import { getLetterGrade, getMarkColor, DB_SEMESTERS, DB_COURSES, VALID_DB_SUBJECTS, type CatalogCourse } from '../lib/utils';
import { parseMark } from '../lib/gpa';
import { semProgress, normalizeSeat, type StudentRow } from '../lib/resultsHelpers';
import { semTheme } from '../lib/semTheme';
import { triggerConfetti } from '../lib/confetti';
import { useAuthStore } from '../store/useAuthStore';
import { supabase } from '../lib/supabase';

type Grades = Record<string, number | ''>;

interface Props {
  student: StudentRow;
  onPrefill?: (s1: Grades, s2: Grades, s3?: Grades, s4?: Grades) => void;
  autoOpenReport?: boolean;
  initialIsEditing?: boolean;
  onMarksUpdated?: (seatNo: string, updatedMarks: Record<string, unknown>) => void;
}

interface RowProps {
  course: CatalogCourse;
  raw: unknown;
  isEditing: boolean;
  canViewMarks: boolean;
  onEdit: (id: string, value: number | '') => void;
}

const CourseRow = ({ course, raw, isEditing, canViewMarks, onEdit }: RowProps) => {
  const marks = parseMark(raw);

  let right: React.ReactNode;
  if (isEditing) {
    right = (
      <div className="flex items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={100}
          value={raw === '' || raw === null || raw === undefined || Number.isNaN(Number(raw)) ? '' : Number(raw)}
          onChange={e => {
            const v = e.target.value === '' ? '' : Math.min(100, Math.max(0, Number(e.target.value)));
            onEdit(course.id, v);
          }}
          placeholder="0-100"
          aria-label={`Marks for ${course.name}`}
          className="w-20 px-2 py-1.5 bg-white border-2 border-black rounded font-mono font-bold text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#801618]"
        />
        <span className="w-6 text-center text-xs font-black text-gray-600">{marks !== null ? getLetterGrade(marks) : '—'}</span>
      </div>
    );
  } else if (!canViewMarks) {
    right = (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded-md border border-gray-200">
        <Lock size={10} /> Hidden
      </span>
    );
  } else if (marks === null) {
    right = <span className="text-[11px] font-bold text-gray-400 italic">Pending</span>;
  } else {
    right = (
      <div className="flex items-center gap-2">
        <span className={`font-mono font-black text-base ${getMarkColor(marks)}`}>{marks}</span>
        <span className="min-w-[2rem] text-center text-[11px] font-black bg-black text-white px-1.5 py-0.5 rounded">{getLetterGrade(marks)}</span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 py-3 border-b border-black/10 last:border-0">
      <div className="min-w-0">
        <p className="text-sm font-bold text-textMain leading-snug break-words">{course.name}</p>
        <p className="text-[11px] text-textMuted font-mono mt-0.5">
          {course.code} · {course.credits} Cr
        </p>
      </div>
      <div className="justify-self-end">{right}</div>
    </div>
  );
};

export const StudentResultCard = ({
  student: initialStudent,
  onPrefill,
  autoOpenReport = false,
  initialIsEditing = false,
  onMarksUpdated,
}: Props) => {
  const { user, profile, openAuthModal } = useAuthStore();
  const [overrides, setOverrides] = useState<Record<string, unknown>>({});
  const student: StudentRow = { ...initialStudent, ...overrides };

  const [isReportModalOpen, setIsReportModalOpen] = useState(autoOpenReport);
  const [reportMessage, setReportMessage] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  const seatUpper = normalizeSeat(student['Seat No']);
  const isOwner = !!profile?.seat_no && normalizeSeat(profile.seat_no) === seatUpper;
  const isAdmin = profile?.is_admin ?? false;
  const isHidden = !!student.is_hidden || (isOwner && profile?.show_results_publicly === false);
  const canViewMarks = !isHidden || isOwner || isAdmin;
  const canEdit = isOwner || isAdmin;

  const snapshotMarks = (): Grades => {
    const initial: Grades = {};
    DB_COURSES.forEach(c => {
      const m = parseMark(student[c.id]);
      initial[c.id] = m === null ? '' : m;
    });
    return initial;
  };

  const startsEditing = initialIsEditing && canEdit;
  const [isEditing, setIsEditing] = useState(startsEditing);
  const [editedMarks, setEditedMarks] = useState<Grades>(() => (startsEditing ? snapshotMarks() : {}));
  const [isSavingMarks, setIsSavingMarks] = useState(false);

  const startEditing = () => {
    if (!user) {
      toast('Sign in to your student account to edit your official marks.', { icon: '🔒' });
      openAuthModal('signin');
      return;
    }
    if (!canEdit) {
      toast.error(`You can only edit marks for your own seat number (${profile?.seat_no || 'Unassigned'}).`, { id: 'auth-err-edit' });
      return;
    }
    setEditedMarks(snapshotMarks());
    setIsEditing(true);
  };

  const handleSaveAllMarks = async () => {
    if (!canEdit) return;
    setIsSavingMarks(true);

    try {
      const targetSeatNo = seatUpper;
      if (!targetSeatNo) {
        toast.error('Missing seat number.');
        return;
      }

      const updates: Record<string, number | null> = {};
      Object.entries(editedMarks).forEach(([subId, markVal]) => {
        const cleanKey = subId.toLowerCase().replace(/-/g, '');
        if (VALID_DB_SUBJECTS.has(cleanKey)) {
          updates[cleanKey] = markVal !== '' && markVal !== null && markVal !== undefined ? Number(markVal) : null;
        }
      });

      if (Object.keys(updates).length === 0) {
        setIsEditing(false);
        return;
      }

      const { error: sbError } = await supabase.from('student_results').update(updates).eq('seat_no', targetSeatNo);

      if (sbError) {
        const { data: { session } } = await supabase.auth.getSession();
        const res = await fetch('/api/update-marks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
          body: JSON.stringify({ seat_no: targetSeatNo, marks_payload: updates }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || sbError.message || 'Failed to update marks.');
        }
      }

      setOverrides(prev => ({ ...prev, ...updates }));
      onMarksUpdated?.(targetSeatNo, updates);
      setIsEditing(false);
      triggerConfetti();
      toast.success('Marks updated successfully! 🎉');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update marks.');
    } finally {
      setIsSavingMarks(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportMessage.trim()) return;
    setIsSubmittingReport(true);

    try {
      const response = await fetch('https://formsubmit.co/ajax/muhammadasadk42@gmail.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: student['Name'],
          seat_no: student['Seat No'],
          message: reportMessage,
          _subject: `Correction Request for Seat No: ${student['Seat No']}`,
          _template: 'table',
        }),
      });

      if (response.ok) {
        setReportSuccess(true);
        toast.success('Report submitted successfully!');
        setTimeout(() => {
          setIsReportModalOpen(false);
          setReportSuccess(false);
          setReportMessage('');
        }, 2500);
      } else {
        toast.error('Failed to submit report. Please try again.');
      }
    } catch {
      toast.error('Network error. Please try again later.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handlePrefill = () => {
    if (!onPrefill || !canViewMarks) return;
    const toGrades = (sem: number): Grades => {
      const out: Grades = {};
      DB_SEMESTERS.find(s => s.sem === sem)?.courses.forEach(c => {
        const m = parseMark(student[c.id]);
        out[c.code] = m === null ? '' : m;
      });
      return out;
    };
    onPrefill(toGrades(1), toGrades(2), toGrades(3), toGrades(4));
  };

  const handleShare = async () => {
    const payload = {
      title: 'UBIT Results Portal',
      text: `${student['Name']} — UBIT BSCS 2024–28 results`,
      url: window.location.href,
    };
    const shared = await shareNative(payload);
    if (!shared) {
      const ok = await copyToClipboard(window.location.href);
      if (ok) toast.success('Result link copied to clipboard!');
      else shareWhatsApp(payload);
    }
  };

  const btnBase = 'flex items-center justify-center gap-2 px-3 py-3 border-2 border-black font-black text-xs sm:text-sm rounded-xl shadow-[3px_3px_0px_0px_#000] transition-all min-w-0';

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4 min-w-0">
      <div className="bg-white rounded-2xl p-4 sm:p-7 border-2 border-black shadow-[4px_4px_0px_0px_#000]">
        <div className="flex flex-wrap items-center gap-1.5 mb-2.5 pr-10 sm:pr-0">
          <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-[#801618] text-white border border-black">
            Student Record
          </span>
          {isHidden && (
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-red-100 text-red-800 border border-red-400 inline-flex items-center gap-1">
              <Lock size={10} /> Marks Hidden
            </span>
          )}
          {canEdit && (
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-green-100 text-green-800 border border-green-400">
              {isAdmin ? 'Admin Mode' : 'Your Account'}
            </span>
          )}
        </div>

        <h2 className="text-xl sm:text-2xl font-black text-textMain tracking-tight break-words leading-tight">{student['Name']}</h2>
        <p className="text-sm text-textMuted font-mono mt-1 break-all">
          Seat No: <span className="font-bold text-textMain">{student['Seat No']}</span>
        </p>

        {!canViewMarks ? (
          <div className="mt-4 p-3.5 bg-rose-50 border-2 border-black rounded-xl text-xs shadow-[2px_2px_0px_0px_#000] flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#801618] text-white border border-black flex items-center justify-center shrink-0">
              <Lock size={15} />
            </div>
            <div className="min-w-0">
              <h4 className="font-black text-black text-sm">Marks kept private by student</h4>
              <p className="text-gray-600 mt-0.5 leading-relaxed">This student chose to hide their scores. Only they or an admin can view them.</p>
              <p className="text-[11px] text-gray-600 mt-2">
                Are you this student?{' '}
                <button onClick={() => openAuthModal('signin')} className="text-black font-black underline hover:text-[#801618]">
                  Sign in
                </button>
              </p>
            </div>
          </div>
        ) : isHidden && isOwner ? (
          <div className="mt-4 p-3 bg-green-50 border-2 border-green-600 rounded-xl text-xs font-semibold text-green-900 flex items-start gap-2.5">
            <Lock size={14} className="shrink-0 mt-0.5" />
            <p className="min-w-0">
              <strong>Privacy is on:</strong> others see only your name with a hidden tag. Change this anytime from your Profile.
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-5 pt-4 border-t-2 border-black/10">
          {isEditing ? (
            <div className="flex gap-2 w-full">
              <button
                onClick={handleSaveAllMarks}
                disabled={isSavingMarks}
                className={`${btnBase} flex-1 bg-green-500 hover:bg-green-400 text-white disabled:opacity-60`}
              >
                {isSavingMarks ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                <span>Save Marks</span>
              </button>
              <button
                onClick={() => setIsEditing(false)}
                disabled={isSavingMarks}
                aria-label="Cancel editing"
                className={`${btnBase} bg-white hover:bg-gray-100 text-black disabled:opacity-60`}
              >
                <X size={15} />
              </button>
            </div>
          ) : (
            <button onClick={startEditing} className={`${btnBase} bg-[#801618] hover:bg-[#9b1b1e] text-white`}>
              <Edit3 size={15} strokeWidth={2.5} />
              <span>{canEdit ? 'Edit Marks' : 'Claim & Edit'}</span>
            </button>
          )}

          <button
            onClick={handlePrefill}
            disabled={!canViewMarks}
            className={`${btnBase} ${canViewMarks ? 'bg-black hover:bg-gray-800 text-white' : 'bg-gray-100 text-gray-400 cursor-not-allowed shadow-none'}`}
          >
            <Calculator size={15} strokeWidth={2.5} />
            <span>Load into Calculator</span>
          </button>

          <button
            onClick={() => {
              if (!canViewMarks) return;
              triggerConfetti();
              toast.promise(
                import('../lib/transcriptGenerator').then(({ generateTranscriptPDF }) =>
                  generateTranscriptPDF(student)
                ),
                {
                  loading: 'Generating PDF transcript...',
                  success: 'Transcript downloaded!',
                  error: 'Could not generate transcript.',
                }
              );
            }}
            disabled={!canViewMarks}
            className={`${btnBase} ${canViewMarks ? 'bg-[#e6b400] hover:bg-[#f0c000] text-black' : 'bg-gray-100 text-gray-400 cursor-not-allowed shadow-none'}`}
          >
            <Download size={15} strokeWidth={2.5} />
            <span>PDF Transcript</span>
          </button>
        </div>

        <div className="flex items-center justify-between mt-3 flex-wrap gap-x-3 gap-y-2">
          {canViewMarks ? (
            <button
              onClick={handleShare}
              className="text-[11px] font-bold text-gray-700 hover:text-black inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-gray-300 hover:border-black bg-gray-50"
              aria-label="Share student result"
            >
              <Share2 size={12} />
              <span>Share</span>
            </button>
          ) : (
            <span />
          )}
          <button
            onClick={() => setIsReportModalOpen(true)}
            className="text-[11px] font-bold text-red-600 hover:text-red-800 inline-flex items-center gap-1 underline"
          >
            <AlertTriangle size={12} />
            <span>Report a missing or wrong mark</span>
          </button>
        </div>
      </div>

      {DB_SEMESTERS.map(({ sem, courses }, si) => {
        const theme = semTheme(sem);
        const progress = semProgress(isEditing ? { ...student, ...editedMarks } : student, sem);
        return (
          <motion.section
            key={sem}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 + si * 0.05 }}
            className="bg-white rounded-xl border-2 border-black overflow-hidden shadow-[3px_3px_0px_0px_#000]"
          >
            <div className={`flex items-center justify-between gap-3 px-4 py-2.5 border-b-2 border-black ${theme.head}`}>
              <div className="flex items-center gap-2 min-w-0">
                <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${theme.bar}`} />
                <h3 className="text-sm font-black uppercase tracking-wider text-black truncate">Semester {sem}</h3>
              </div>
              <span className={`shrink-0 text-[10px] font-black px-2 py-0.5 rounded border ${theme.chip}`}>
                {canViewMarks ? `${progress.announced}/${progress.total} announced` : 'Private'}
              </span>
            </div>
            <div className="px-4">
              {courses.map(c => (
                <CourseRow
                  key={c.id}
                  course={{ ...c, sem }}
                  raw={isEditing ? editedMarks[c.id] : student[c.id]}
                  isEditing={isEditing}
                  canViewMarks={canViewMarks}
                  onEdit={(id, v) => setEditedMarks(prev => ({ ...prev, [id]: v }))}
                />
              ))}
            </div>
          </motion.section>
        );
      })}

      <AnimatePresence>
        {isReportModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm overflow-y-auto"
            onClick={() => !isSubmittingReport && setIsReportModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-2xl border-2 border-black shadow-[5px_5px_0px_0px_#000] my-auto"
            >
              <div className="p-5 sm:p-7">
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="p-2.5 bg-red-500/10 text-red-500 rounded-xl border border-red-500/20 shrink-0">
                      <AlertTriangle size={22} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg sm:text-xl font-black text-textMain tracking-tight">Report an Issue</h3>
                      <p className="text-xs sm:text-sm text-textMuted">Submit a correction for a missing or wrong mark.</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsReportModalOpen(false)}
                    disabled={isSubmittingReport}
                    aria-label="Close report form"
                    className="p-2 text-textMuted hover:text-textMain hover:bg-surfaceHighlight rounded-full disabled:opacity-50 shrink-0"
                  >
                    <XCircle size={20} />
                  </button>
                </div>

                {reportSuccess ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="w-16 h-16 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center border-2 border-green-500 mb-4">
                      <CheckCircle size={32} />
                    </div>
                    <h4 className="text-lg font-bold text-textMain mb-1">Report submitted</h4>
                    <p className="text-textMuted text-sm">We'll review it shortly.</p>
                  </div>
                ) : (
                  <form onSubmit={handleReportSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-surfaceHighlight/60 rounded-xl border border-black/10">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-textMuted uppercase tracking-wider block mb-0.5">Name</span>
                        <span className="text-sm font-semibold text-textMain break-words">{student['Name']}</span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-textMuted uppercase tracking-wider block mb-0.5">Seat No</span>
                        <span className="text-sm font-bold text-textMain font-mono break-all">{student['Seat No']}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="report-message" className="text-xs font-bold text-textMain uppercase tracking-wider">
                        Describe the issue
                      </label>
                      <textarea
                        id="report-message"
                        value={reportMessage}
                        onChange={e => setReportMessage(e.target.value)}
                        placeholder="e.g. My Applied Physics marks are missing. I got 78."
                        className="w-full h-28 px-3.5 py-3 bg-white border-2 border-black rounded-xl outline-none text-base sm:text-sm text-textMain resize-none"
                        required
                        disabled={isSubmittingReport}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingReport || !reportMessage.trim()}
                      className={`${btnBase} w-full bg-[#801618] hover:bg-[#9b1b1e] text-white disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {isSubmittingReport ? (
                        <>
                          <Loader2 size={17} className="animate-spin" /> Submitting...
                        </>
                      ) : (
                        <>
                          <Send size={17} /> Submit Report
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
