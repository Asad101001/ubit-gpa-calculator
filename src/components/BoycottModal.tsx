import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X, PartyPopper } from 'lucide-react';
import { useEscapeKey } from '../lib/useEscapeKey';

interface BoycottModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  errorCode?: string;
  variant?: 'exam' | 'fresh';
}

export const BoycottModal = ({ 
  isOpen, onClose, 
  title = "Access Denied",
  message = "Semester 03 data unavailable as examinations are about to commence.",
  errorCode = "ERR_EXAMS_PENDING",
  variant = 'exam'
}: BoycottModalProps) => {
  useEscapeKey(isOpen, onClose);
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div 
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="bg-surface border border-border rounded-3xl p-6 sm:p-8 max-w-lg w-full relative overflow-hidden shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
             <div className="absolute inset-0 pointer-events-none opacity-90 overflow-hidden flex flex-col justify-center gap-8 -rotate-12 scale-150">
               {[...Array(6)].map((_, i) => (
                 <div key={i} className={`w-full h-12 font-black text-2xl tracking-widest uppercase flex items-center overflow-hidden shadow-xl ${variant === 'fresh' ? 'bg-accent-500 text-white' : 'bg-[#801618] text-white'}`} style={{ transform: i % 2 === 0 ? 'translateX(-10%)' : 'translateX(-5%)' }}>
                   <div className="flex whitespace-nowrap animate-tape-scroll" style={{ animationDirection: i % 2 === 0 ? 'normal' : 'reverse', animationDuration: '4s' }}>
                     {[...Array(10)].map((_, j) => (
                       <span key={j} className="px-4">
                         {variant === 'fresh' ? '🎓 SEMESTER JUST STARTED 🎓' : '⚠️ EXAMS PENDING ⚠️'}
                       </span>
                     ))}
                   </div>
                 </div>
               ))}
            </div>

            <button 
              onClick={onClose}
              className="absolute top-4 right-4 z-10 p-2 bg-surfaceHighlight hover:bg-brand-500/10 rounded-full text-textMuted hover:text-textMain transition-colors"
            >
              <X size={20} />
            </button>

            <div className="relative z-10 flex flex-col items-center justify-center min-h-[250px] text-center bg-surface/90 p-6 rounded-2xl backdrop-blur-md border border-border">
              {variant === 'fresh' 
                ? <PartyPopper size={48} className="text-accent-500 mb-4" />
                : <AlertTriangle size={48} className="text-[#801618] mb-4" />
              }
              <h2 className="text-3xl font-black text-textMain mb-2 uppercase tracking-tight">{title}</h2>
              <p className="text-textMuted font-medium">{message}</p>
              <p className={`text-sm mt-4 font-mono ${variant === 'fresh' ? 'text-accent-500' : 'text-brand-500'}`}>{errorCode}</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
