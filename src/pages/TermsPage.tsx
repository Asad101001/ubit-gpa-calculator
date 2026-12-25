import { motion } from 'framer-motion';
import { ArrowLeft, FileText, CheckCircle2, AlertTriangle, Shield, Users, HardDrive, Scale } from 'lucide-react';

interface TermsPageProps {
  onBack: () => void;
  embedded?: boolean;
}

const SECTIONS = [
  {
    icon: AlertTriangle,
    title: '1. Unofficial Tool & Estimates',
    summary: 'Use this portal for planning—not as your official university transcript.',
    points: [
      'This is an independent, student-built project for BSCS Batch 2024–28 at UBIT, University of Karachi. It is not run or endorsed by the university.',
      'GPA, CGPA, and PDF transcripts are calculated from the marks entered or published here. Always verify important decisions against official University of Karachi Semester Examination records.',
    ],
  },
  {
    icon: Shield,
    title: '2. Accounts, Seat Numbers & Mark Edits',
    summary: 'Only claim your own seat number. Changes are logged for accuracy.',
    points: [
      'Each seat number can only be linked to one verified student account.',
      'You may edit marks only for your own verified seat number (or as an authorized site admin).',
      'To protect the class roster from tampering, mark edits are recorded in an admin-only audit log with timestamps and before/after values.',
    ],
  },
  {
    icon: Users,
    title: '3. Leaderboard & Community Rules',
    summary: 'Keep submissions honest and respectful.',
    points: [
      'Leaderboard entries are computed server-side from your saved marks—do not attempt to spoof or submit someone else’s seat number.',
      'Offensive names, spam, harassment, or impersonation of students or faculty will be removed without notice.',
    ],
  },
  {
    icon: HardDrive,
    title: '4. Local Storage & Privacy Controls',
    summary: 'Your calculator stays on your device; your visibility is your choice.',
    points: [
      'Unauthenticated calculator inputs are stored locally in your browser so your draft stays saved offline.',
      'Signed-in students can hide their marks from the public directory anytime from their Profile page. Hidden marks are stripped server-side before public results are sent.',
    ],
  },
  {
    icon: Scale,
    title: '5. Changes & Liability',
    summary: 'Provided as-is to help the batch.',
    points: [
      'The tool is provided “as is” with no warranty of uninterrupted availability or zero errors. Report any wrong or missing mark using the Report button on any result card.',
      'These terms may be updated as new semesters and features roll out. Continued use means you accept the latest version.',
    ],
  },
];

export const TermsPage = ({ onBack, embedded = false }: TermsPageProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="max-w-4xl mx-auto space-y-5 pb-24 sm:pb-16"
    >
      {!embedded && (
        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-gray-100 text-black rounded-xl border-2 border-black font-black text-xs shadow-[2.5px_2.5px_0px_0px_#000000] active:translate-x-0.5 active:translate-y-0.5 transition-all"
          >
            <ArrowLeft size={15} strokeWidth={2.5} />
            Back
          </button>
          <span className="text-[11px] font-bold text-gray-600">Updated Dec 2026</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border-2 border-black shadow-[4px_4px_0px_0px_#000000] overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-8 border-b-2 border-black bg-rose-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 sm:p-3 bg-[#801618] text-white border-2 border-black rounded-xl shadow-[2px_2px_0px_0px_#000000] shrink-0">
              <FileText size={24} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-black tracking-tight leading-tight">
                Terms of Service
              </h1>
              <p className="text-xs text-gray-600 font-semibold mt-0.5">
                Plain-English terms for UBIT Results Hub (BSCS Batch 2024–28)
              </p>
            </div>
          </div>
          <span className="self-start sm:self-center text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-white border-2 border-black text-black shrink-0">
            Updated Dec 2026
          </span>
        </div>

        {/* Quick Summary Box */}
        <div className="p-4 sm:p-6 border-b-2 border-black/15 bg-amber-50/70">
          <p className="text-[11px] font-black uppercase tracking-wider text-amber-900 mb-2">
            Quick Summary (TL;DR)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-bold text-black">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-emerald-700 shrink-0" />
              <span>Unofficial student planning tool</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-emerald-700 shrink-0" />
              <span>Hide your marks anytime in Profile</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-emerald-700 shrink-0" />
              <span>Claim only your own seat number</span>
            </div>
          </div>
        </div>

        {/* Sections */}
        <div className="p-4 sm:p-8 space-y-4">
          {SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <section
                key={section.title}
                className="p-4 rounded-xl border-2 border-black/15 bg-gray-50/60 space-y-2"
              >
                <div className="flex items-start gap-2.5">
                  <div className="p-1.5 rounded-lg bg-white border border-black text-[#801618] shrink-0 mt-0.5">
                    <Icon size={15} strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-black text-black leading-snug">
                      {section.title}
                    </h2>
                    <p className="text-xs font-bold text-[#801618] mt-0.5">{section.summary}</p>
                  </div>
                </div>
                <ul className="space-y-1.5 pl-9 list-disc text-xs sm:text-sm text-gray-700 leading-relaxed">
                  {section.points.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        {/* Footer Action */}
        <div className="p-4 sm:p-6 border-t-2 border-black bg-gray-50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <p className="text-xs font-bold text-gray-600 text-center sm:text-left">
            Questions or corrections? Use <span className="text-black">Report a missing or wrong mark</span> on any result card.
          </p>
          <button
            onClick={onBack}
            className="px-5 py-2.5 bg-[#801618] hover:bg-[#9b1b1e] text-white font-black text-xs rounded-xl border-2 border-black shadow-[2.5px_2.5px_0px_0px_#000000] active:translate-x-0.5 active:translate-y-0.5 transition-all shrink-0"
          >
            Got It, Go Back
          </button>
        </div>
      </div>
    </motion.div>
  );
};
