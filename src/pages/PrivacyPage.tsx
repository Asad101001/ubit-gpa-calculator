import { motion } from 'framer-motion';
import { ArrowLeft, ShieldCheck, AlertCircle, ExternalLink, Lock, EyeOff, Database, Server } from 'lucide-react';

interface PrivacyPageProps {
  onBack: () => void;
  embedded?: boolean;
}

const PRIVACY_SECTIONS = [
  {
    icon: EyeOff,
    title: '1. Hiding Your Marks (Server-Side Protection)',
    text: 'When you switch visibility to Private in your Profile, our server endpoint (/api/results) strips all of your subject marks to null before returning data to the public. Others only see your name, seat number, and a Hidden badge. Only you and authorized admins can view your scores.',
  },
  {
    icon: Database,
    title: '2. What We Store',
    text: 'If you create an account, Supabase stores your email, full name, seat number, visibility preference, and account timestamps (joined/updated). Emails and IP addresses are never exposed in public API responses or the leaderboard.',
  },
  {
    icon: Server,
    title: '3. Local Browser Storage & PDFs',
    text: 'Calculator inputs are saved locally in your browser so you can work offline. PDF transcripts are generated entirely on your device inside the browser—your calculator preview marks are not uploaded to a server just to build a PDF.',
  },
  {
    icon: Lock,
    title: '4. Security & Non-Affiliation',
    text: 'Access is protected by PostgreSQL Row-Level Security (RLS), role guards, and authenticated JWT checks. We never sell or share student data with third parties. All UBIT and University of Karachi names and marksheet references belong to the university.',
  },
];

export const PrivacyPage = ({ onBack, embedded = false }: PrivacyPageProps) => {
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
        <div className="p-5 sm:p-8 border-b-2 border-black bg-emerald-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 sm:p-3 bg-[#801618] text-white border-2 border-black rounded-xl shadow-[2px_2px_0px_0px_#000000] shrink-0">
              <ShieldCheck size={24} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-black tracking-tight leading-tight">
                Privacy & Disclaimer
              </h1>
              <p className="text-xs text-gray-600 font-semibold mt-0.5">
                How your account, marks, and visibility settings are protected
              </p>
            </div>
          </div>
          <span className="self-start sm:self-center text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-white border-2 border-black text-black shrink-0">
            Updated Dec 2026
          </span>
        </div>

        {/* Disclaimer callout */}
        <div className="p-4 sm:px-8 bg-amber-50/80 border-b-2 border-black/15 flex items-start gap-2.5">
          <AlertCircle className="text-amber-700 shrink-0 mt-0.5" size={18} />
          <p className="text-xs font-bold text-black leading-relaxed">
            This is an open-source, student-led portal for BSCS Batch 2024–28. It is not officially operated, owned, or endorsed by the University of Karachi.
          </p>
        </div>

        {/* Sections */}
        <div className="p-4 sm:p-8 space-y-4">
          {PRIVACY_SECTIONS.map((s) => {
            const Icon = s.icon;
            return (
              <section key={s.title} className="p-4 rounded-xl border-2 border-black/15 bg-gray-50/60 space-y-1.5">
                <h2 className="text-sm sm:text-base font-black text-black flex items-center gap-2">
                  <Icon className="text-[#801618] shrink-0" size={16} strokeWidth={2.5} />
                  {s.title}
                </h2>
                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed pl-6">{s.text}</p>
              </section>
            );
          })}

          <div className="pt-2">
            <a
              href="https://github.com/Asad101001/ubit-gpa-calculator"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-black text-black bg-white hover:bg-gray-100 border-2 border-black px-4 py-2.5 rounded-xl shadow-[2.5px_2.5px_0px_0px_#000000] transition-all"
            >
              <ExternalLink size={14} strokeWidth={2.5} />
              Inspect Source Code on GitHub
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-6 border-t-2 border-black bg-gray-50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <span className="text-xs font-bold text-gray-600 text-center sm:text-left">
            UBIT Results Hub Data Protection Notice
          </span>
          <button
            onClick={onBack}
            className="px-5 py-2.5 bg-black hover:bg-gray-800 text-white font-black text-xs rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_#000] transition-all"
          >
            Close & Return
          </button>
        </div>
      </div>
    </motion.div>
  );
};
