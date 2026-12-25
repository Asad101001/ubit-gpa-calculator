import { useState } from 'react';
import { ArrowLeft, FileText, ShieldCheck, BookOpen } from 'lucide-react';
import { TermsPage } from './TermsPage';
import { PrivacyPage } from './PrivacyPage';
import { GradingPage } from './GradingPage';

interface LegalPageProps {
  initialSubTab?: 'terms' | 'privacy' | 'grading';
  onBack: () => void;
}

export const LegalPage = ({ initialSubTab = 'terms', onBack }: LegalPageProps) => {
  const [subTab, setSubTab] = useState<'terms' | 'privacy' | 'grading'>(initialSubTab);
  const [prevInitial, setPrevInitial] = useState(initialSubTab);
  if (initialSubTab !== prevInitial) {
    setPrevInitial(initialSubTab);
    setSubTab(initialSubTab);
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Single clean sub-nav switcher */}
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-2 bg-white p-1.5 sm:p-2 rounded-xl sm:rounded-2xl border-2 border-black shadow-[3px_3px_0px_0px_#000000]">
        <button
          onClick={onBack}
          aria-label="Go back"
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 bg-gray-100 hover:bg-[#801618] hover:text-white text-black rounded-lg sm:rounded-xl border-2 border-black font-black text-xs transition-all shrink-0"
        >
          <ArrowLeft size={15} strokeWidth={2.5} />
          <span className="hidden sm:inline">Back</span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none">
          {[
            { id: 'terms', label: 'Terms', fullLabel: 'Terms of Service', icon: FileText },
            { id: 'privacy', label: 'Privacy', fullLabel: 'Privacy Policy', icon: ShieldCheck },
            { id: 'grading', label: 'Grading', fullLabel: 'Grading Scale', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id as 'terms' | 'privacy' | 'grading')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl text-xs font-black whitespace-nowrap border-2 border-black transition-all ${
                  isActive
                    ? 'bg-[#801618] text-white shadow-[2px_2px_0px_0px_#000000]'
                    : 'bg-white text-gray-700 hover:text-black hover:bg-gray-100'
                }`}
              >
                <Icon size={14} strokeWidth={2.5} />
                <span className="sm:hidden">{tab.label}</span>
                <span className="hidden sm:inline">{tab.fullLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Render selected modular sub-page */}
      {subTab === 'terms' && <TermsPage onBack={onBack} embedded />}
      {subTab === 'privacy' && <PrivacyPage onBack={onBack} embedded />}
      {subTab === 'grading' && <GradingPage onBack={onBack} />}
    </div>
  );
};
