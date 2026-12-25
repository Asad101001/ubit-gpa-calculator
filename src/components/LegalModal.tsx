import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, Scale, FileText, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { useEscapeKey } from '../lib/useEscapeKey';

interface LegalModalProps {
  isOpen: boolean;
  initialTab?: 'terms' | 'privacy' | 'grading';
  onClose: () => void;
}

const GRADING_ROWS = [
  { range: '85 - 100', gp: '4.0', grade: 'A+', status: 'Outstanding', color: 'text-emerald-700' },
  { range: '80 - 84', gp: '3.8', grade: 'A-', status: 'Excellent', color: 'text-emerald-600' },
  { range: '75 - 79', gp: '3.4', grade: 'B+', status: 'Very Good', color: 'text-blue-700' },
  { range: '71 - 74', gp: '3.0', grade: 'B', status: 'Good', color: 'text-blue-600' },
  { range: '68 - 70', gp: '2.8', grade: 'B-', status: 'Above Average', color: 'text-gray-700' },
  { range: '64 - 67', gp: '2.4', grade: 'C+', status: 'Average', color: 'text-gray-700' },
  { range: '61 - 63', gp: '2.0', grade: 'C', status: 'Satisfactory', color: 'text-gray-700' },
  { range: '57 - 60', gp: '1.8', grade: 'D+', status: 'Pass', color: 'text-amber-700' },
  { range: '50 - 56', gp: '1.0 - 1.4', grade: 'D', status: 'Pass (Minimum)', color: 'text-amber-700' },
  { range: '< 50', gp: '0.0', grade: 'F', status: 'Fail', color: 'text-red-700' },
];

export const LegalModal = ({ isOpen, initialTab = 'terms', onClose }: LegalModalProps) => {
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy' | 'grading'>(initialTab);
  const [prevSyncKey, setPrevSyncKey] = useState(`${isOpen}-${initialTab}`);
  const syncKey = `${isOpen}-${initialTab}`;
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    setActiveTab(initialTab);
  }
  useEscapeKey(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-6">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-3xl bg-white border-2 border-black rounded-2xl shadow-[6px_6px_0px_0px_#000000] overflow-hidden z-10 flex flex-col max-h-[88vh]"
        >
          {/* Header */}
          <div className="p-4 sm:p-6 bg-rose-50/70 border-b-2 border-black shrink-0">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#801618] border-2 border-black flex items-center justify-center text-white shadow-[2px_2px_0px_0px_#000] shrink-0">
                  <Scale className="w-5 h-5" strokeWidth={2.5} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-black text-black tracking-tight leading-tight">
                    Terms, Privacy & Grading
                  </h2>
                  <p className="text-[11px] sm:text-xs text-gray-600 font-semibold mt-0.5 truncate">
                    DCS (UBIT) · University of Karachi · Unofficial Portal
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="w-9 h-9 rounded-xl bg-white hover:bg-[#801618] hover:text-white text-black border-2 border-black shadow-[2px_2px_0px_0px_#000] flex items-center justify-center transition-all shrink-0"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-1.5 sm:gap-2 mt-4 overflow-x-auto scrollbar-none">
              {[
                { id: 'terms', label: 'Terms of Service', icon: FileText },
                { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
                { id: 'grading', label: 'Grading Scale', icon: Scale },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as 'terms' | 'privacy' | 'grading')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black whitespace-nowrap border-2 border-black transition-all ${
                      isActive
                        ? 'bg-[#801618] text-white shadow-[2px_2px_0px_0px_#000]'
                        : 'bg-white text-gray-700 hover:text-black hover:bg-gray-100'
                    }`}
                  >
                    <Icon size={13} strokeWidth={2.5} />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-sm text-black leading-relaxed flex-1">
            {activeTab === 'terms' && (
              <div className="space-y-4">
                <div className="p-3.5 bg-amber-50 border-2 border-black rounded-xl flex items-start gap-2.5">
                  <AlertCircle className="text-amber-700 shrink-0 mt-0.5" size={17} />
                  <p className="text-xs font-bold text-black">
                    Unofficial student-built tool for BSCS Batch 2024–28. Always confirm official records with the University of Karachi Examination Section.
                  </p>
                </div>

                <div className="space-y-3 text-xs sm:text-sm text-gray-700">
                  <div>
                    <h3 className="font-black text-black flex items-center gap-1.5 mb-1">
                      <CheckCircle2 className="text-emerald-700 shrink-0" size={15} />
                      1. Educational Estimation Only
                    </h3>
                    <p className="pl-5">GPAs, CGPAs, and generated PDF transcripts are estimates based on entered or published marks and do not replace official university transcripts.</p>
                  </div>
                  <div>
                    <h3 className="font-black text-black flex items-center gap-1.5 mb-1">
                      <CheckCircle2 className="text-emerald-700 shrink-0" size={15} />
                      2. Accounts & Honest Use
                    </h3>
                    <p className="pl-5">Claim only your own seat number. Edits are logged in an admin-only audit log to prevent tampering. Spam, impersonation, or offensive leaderboard entries are removed.</p>
                  </div>
                  <div>
                    <h3 className="font-black text-black flex items-center gap-1.5 mb-1">
                      <CheckCircle2 className="text-emerald-700 shrink-0" size={15} />
                      3. Browser Storage & Privacy
                    </h3>
                    <p className="pl-5">Calculator drafts stay in your browser’s Local Storage. Signed-in students can hide marks anytime from Profile.</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="space-y-4">
                <div className="p-3.5 bg-amber-50 border-2 border-black rounded-xl flex items-start gap-2.5">
                  <AlertCircle className="text-amber-700 shrink-0 mt-0.5" size={17} />
                  <p className="text-xs font-bold text-black">
                    Not officially operated, owned, or endorsed by the University of Karachi.
                  </p>
                </div>

                <div className="space-y-3 text-xs sm:text-sm text-gray-700">
                  <div>
                    <h3 className="font-black text-black mb-1">Hidden Marks Protection</h3>
                    <p>When set to Private, <code>/api/results</code> strips your marks to <code>null</code> server-side before public responses are sent. Emails and IP addresses are never exposed publicly.</p>
                  </div>
                  <div>
                    <h3 className="font-black text-black mb-1">Local Transcript Generation</h3>
                    <p>PDF transcripts are rendered entirely in your browser and never require uploading your calculator draft.</p>
                  </div>
                </div>

                <a
                  href="https://github.com/Asad101001/ubit-gpa-calculator"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-black text-black bg-white hover:bg-gray-100 border-2 border-black px-3.5 py-2 rounded-xl shadow-[2px_2px_0px_0px_#000] transition-all"
                >
                  <ExternalLink size={14} /> View Source on GitHub
                </a>
              </div>
            )}

            {activeTab === 'grading' && (
              <div className="space-y-3">
                <p className="text-xs sm:text-sm text-gray-700">
                  GPA = Sum of (Course Credits × Grade Point) ÷ Total Credits Attempted. Note: 50–52 = 1.0, 53 = 1.1, 54 = 1.2, 55 = 1.3, 56 = 1.4.
                </p>

                <div className="overflow-x-auto rounded-xl border-2 border-black">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-gray-100 text-black font-black border-b-2 border-black">
                      <tr>
                        <th className="py-2 px-3">Marks</th>
                        <th className="py-2 px-3">GP</th>
                        <th className="py-2 px-3">Grade</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/10 font-mono">
                      {GRADING_ROWS.map((row) => (
                        <tr key={row.range} className="hover:bg-gray-50">
                          <td className={`py-2 px-3 font-bold ${row.color}`}>{row.range}</td>
                          <td className="py-2 px-3 font-black text-black">{row.gp}</td>
                          <td className="py-2 px-3 font-bold text-black">{row.grade}</td>
                          <td className={`py-2 px-3 font-sans font-bold ${row.color}`}>{row.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Footer Action */}
          <div className="p-3.5 sm:p-5 bg-gray-50 border-t-2 border-black flex justify-end shrink-0">
            <button
              onClick={onClose}
              className="px-5 py-2 bg-[#801618] hover:bg-[#9b1b1e] text-white font-black text-xs sm:text-sm rounded-xl border-2 border-black shadow-[2.5px_2.5px_0px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 transition-all"
            >
              I Understand & Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
