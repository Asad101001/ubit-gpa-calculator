import { Code, Zap, Database, Activity, ArrowUp, ShieldCheck, FileText, Scale, ExternalLink, Heart, BookOpen } from 'lucide-react';
import type { ViewType } from '../App';

export const Footer = ({ navigateTo }: { navigateTo?: (view: ViewType) => void }) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCalculatorSection = (id: string) => {
    navigateTo?.('calculator');
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  const openResultsArchive = () => {
    navigateTo?.('results');
    setTimeout(() => {
      const btn = document.querySelector('button[title*="marksheet" i], button[aria-label*="marksheet" i]') as HTMLButtonElement | null;
      if (btn) btn.click();
    }, 180);
  };

  return (
    <footer className="w-full bg-white border-t-2 border-black mt-8 sm:mt-16 lg:mt-20 pb-24 sm:pb-12 lg:pb-14 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-10 lg:pt-14 space-y-4 sm:space-y-8 lg:space-y-12">

        {/* Main Footer Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-4 sm:gap-8 lg:gap-12">

          {/* Col 1: Brand & About */}
          <div className="col-span-2 lg:col-span-1 space-y-2 lg:space-y-3.5">
            <div className="flex items-center justify-between lg:justify-start gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-lg overflow-hidden border-2 border-black shadow-[2px_2px_0px_0px_#000] shrink-0">
                  <img src="/images/ubit_logo.webp" alt="UBIT Logo" width="36" height="36" className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-black text-sm text-black tracking-tight leading-none">
                    UBIT <span className="bg-[#801618] text-white px-1 py-0.5 rounded border border-black text-[10px]">RESULTS</span>
                  </h3>
                  <p className="text-[10px] text-gray-600 font-bold uppercase mt-0.5 truncate">DCS · University of Karachi</p>
                </div>
              </div>
              <span className="lg:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#801618] border border-black text-[9px] font-black text-white shrink-0">
                Batch '28
              </span>
            </div>

            <p className="text-[11px] lg:text-xs text-gray-700 font-medium leading-snug lg:leading-relaxed">
              Unofficial student-built results portal, GPA calculator, target advisor, and PDF transcripts for BSCS Batch 2024–2028.
            </p>

            <div className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#801618] border border-black text-[10px] font-black text-white shadow-[1px_1px_0px_0px_#000]">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              BSCS Batch 2024–28 · DCS UOK
            </div>
          </div>

          {/* Col 2: Quick Navigation */}
          <div className="space-y-1.5 lg:space-y-3">
            <h4 className="text-[11px] lg:text-xs font-black text-black uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b-2 border-black/15">
              <BookOpen size={12} className="text-[#801618] shrink-0" />
              Navigate
            </h4>
            <ul className="space-y-1 lg:space-y-2 text-xs font-bold text-gray-700">
              <li>
                <button
                  onClick={() => { navigateTo?.('home'); scrollToTop(); }}
                  className="hover:text-black hover:underline text-left flex items-center gap-1 py-0.5 w-full"
                >
                  <span className="text-[#801618] font-black">›</span>
                  <span>Home</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => openCalculatorSection('calculator')}
                  className="hover:text-black hover:underline text-left flex items-center gap-1 py-0.5 w-full"
                >
                  <span className="text-[#801618] font-black">›</span>
                  <span>GPA Calculator</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => openCalculatorSection('target-advisor')}
                  className="hover:text-black hover:underline text-left flex items-center gap-1 py-0.5 w-full"
                >
                  <span className="text-[#801618] font-black">›</span>
                  <span>Target CGPA</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo?.('results')}
                  className="hover:text-black hover:underline text-left flex items-center gap-1 py-0.5 w-full"
                >
                  <span className="text-[#801618] font-black">›</span>
                  <span>Class Results</span>
                </button>
              </li>
              <li>
                <button
                  onClick={openResultsArchive}
                  className="hover:text-black hover:underline text-left flex items-center gap-1 py-0.5 w-full text-[#801618]"
                >
                  <span className="text-[#801618] font-black">›</span>
                  <span className="lg:hidden">Marksheets PDF</span>
                  <span className="hidden lg:inline">Official Marksheets (PDF Archive)</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo?.('profile')}
                  className="hover:text-black hover:underline text-left flex items-center gap-1 py-0.5 w-full"
                >
                  <span className="text-[#801618] font-black">›</span>
                  <span className="lg:hidden">Profile</span>
                  <span className="hidden lg:inline">Student Profile & Account</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Policies & Info */}
          <div className="space-y-1.5 lg:space-y-3">
            <h4 className="text-[11px] lg:text-xs font-black text-black uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b-2 border-black/15">
              <Scale size={12} className="text-[#801618] shrink-0" />
              Policies
            </h4>
            <ul className="space-y-1 lg:space-y-2 text-xs font-bold text-gray-700">
              <li>
                <button
                  onClick={() => navigateTo?.('terms')}
                  className="hover:text-black hover:underline flex items-center gap-1.5 text-left py-0.5 w-full"
                >
                  <FileText size={12} className="text-gray-500 shrink-0" />
                  <span>Terms of Service</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo?.('privacy')}
                  className="hover:text-black hover:underline flex items-center gap-1.5 text-left py-0.5 w-full"
                >
                  <ShieldCheck size={12} className="text-gray-500 shrink-0" />
                  <span>Privacy Policy</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateTo?.('grading')}
                  className="hover:text-black hover:underline flex items-center gap-1.5 text-left py-0.5 w-full"
                >
                  <Scale size={12} className="text-gray-500 shrink-0" />
                  <span>Grading Scale</span>
                </button>
              </li>
              <li>
                <a
                  href="https://uok.edu.pk/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-black hover:underline flex items-center gap-1.5 py-0.5 w-full"
                >
                  <ExternalLink size={12} className="text-gray-500 shrink-0" />
                  <span className="lg:hidden">UOK Website</span>
                  <span className="hidden lg:inline">University of Karachi Official</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Developer Credits (compact inline row on mobile, full card on laptop) */}
          <div className="col-span-2 lg:col-span-1 space-y-2 lg:space-y-3">
            <h4 className="hidden lg:flex text-xs font-black text-black uppercase tracking-wider items-center gap-1.5 pb-1 border-b-2 border-black/15">
              <Code size={13} className="text-[#801618]" />
              Engineering
            </h4>
            <div className="px-3 py-2 lg:p-3 bg-gray-50 rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_#000] flex items-center justify-between gap-2 lg:block lg:space-y-1.5">
              <div className="min-w-0">
                <p className="text-xs font-black text-black flex items-center gap-1.5">
                  <Heart size={12} className="text-red-500 fill-red-500 shrink-0" /> Crafted by Asad
                </p>
                <p className="hidden lg:block text-[11px] text-gray-600 font-medium">
                  High-performance academic suite built for DCS UBIT students.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold shrink-0 lg:pt-1">
                <a
                  href="https://muhammadasad-portfolio.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-black underline hover:text-[#801618] transition-colors"
                >
                  Portfolio
                </a>
                <span className="text-gray-400">·</span>
                <a
                  href="https://github.com/Asad101001/ubit-gpa-calculator"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-700 hover:text-black flex items-center gap-1 transition-colors"
                >
                  <Code size={12} /> GitHub
                </a>
              </div>
            </div>

            {/* Tech Badges (desktop/tablet only to keep mobile compact) */}
            <div className="hidden sm:flex items-center gap-1.5 flex-wrap pt-0.5">
              {[
                { icon: Code, name: 'React 19' },
                { icon: Zap, name: 'Vite' },
                { icon: Database, name: 'Supabase' },
                { icon: Activity, name: 'Tailwind' },
              ].map((Tech, i) => (
                <div
                  key={i}
                  className="px-2 py-1 rounded-md bg-white border border-black text-[10px] font-bold text-gray-700 flex items-center gap-1 shadow-[1px_1px_0px_0px_#000]"
                >
                  <Tech.icon size={11} />
                  <span>{Tech.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Line & Scroll to Top */}
        <div className="pt-3 sm:pt-6 lg:pt-8 border-t-2 border-black/15 flex items-center justify-between gap-3 text-[11px] sm:text-xs font-bold text-gray-600">
          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-3 min-w-0">
            <span className="truncate">© {new Date().getFullYear()} UBIT Results Hub</span>
            <span className="hidden sm:inline text-gray-400">·</span>
            <span className="text-[10px] sm:text-[11px] font-mono text-gray-500">BSCS Batch 2024–28</span>
          </div>

          <button
            onClick={scrollToTop}
            aria-label="Scroll back to top"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#801618] hover:bg-[#9b1b1e] text-white border-2 border-black shadow-[2px_2px_0px_0px_#000] active:scale-95 text-[11px] sm:text-xs font-black transition-all shrink-0"
          >
            <ArrowUp size={13} strokeWidth={2.5} />
            <span>Top</span>
          </button>
        </div>

      </div>
    </footer>
  );
};
