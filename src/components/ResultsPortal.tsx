import { useState, useMemo, useEffect } from 'react';
import { Search, ChevronDown, ChevronUp, FileText, ArrowLeft, AlertTriangle, Pencil, X, Lock, ExternalLink, LayoutGrid, Table as TableIcon, Info } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

import { StudentResultCard } from './StudentResultCard';
import { OfficialMarksheetsModal } from './OfficialMarksheetsModal';
import { useAuthStore } from '../store/useAuthStore';
import { supabase } from '../lib/supabase';
import { getMarksheetBySubject } from '../lib/resultsArchive';
import { SECTION_A_SEATS } from '../lib/sectionA';
import { DB_COURSES, DB_SEMESTERS, getLetterGrade, getMarkColor, type CatalogCourse } from '../lib/utils';
import { parseMark } from '../lib/gpa';
import { UNANNOUNCED, allSemProgress, normalizeSeat, type StudentRow } from '../lib/resultsHelpers';
import { semTheme } from '../lib/semTheme';

type Grades = Record<string, number | ''>;
type Row = StudentRow;
type RawRow = Record<string, unknown>;

interface ResultsPortalProps {
  onPrefill?: (s1: Grades, s2: Grades, s3?: Grades, s4?: Grades) => void;
}

const ALL = 'all';
const SEM_PREFIX = 'sem-';
const POPUP_Z = 'z-[120]';

const useIsDesktop = () => {
  const query = '(min-width: 1024px)';
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const handler = () => setMatches(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return matches;
};

interface Meta {
  isHidden: boolean;
  isOwner: boolean;
  canViewMarks: boolean;
}

const SortIcon = ({ active, dir }: { active: boolean; dir: 'asc' | 'desc' }) =>
  active ? dir === 'asc' ? <ChevronUp size={13} /> : <ChevronDown size={13} /> : null;

const MarkBadge = ({ raw, compact = false }: { raw: unknown; compact?: boolean }) => {
  const m = parseMark(raw);
  if (m === null) return <span className="text-[11px] font-bold text-gray-400 italic">Pending</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`font-mono font-black ${compact ? 'text-sm' : 'text-base'} ${getMarkColor(m)}`}>{m}</span>
      <span className="text-[10px] font-black bg-black text-white px-1.5 py-0.5 rounded">{getLetterGrade(m)}</span>
    </span>
  );
};

const HiddenTag = ({ label = 'Hidden' }: { label?: string }) => (
  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border bg-gray-100 text-gray-600 border-gray-300">
    <Lock size={9} /> {label}
  </span>
);

const OwnerTag = () => (
  <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#801618] text-white border border-black">You</span>
);

interface CardProps {
  student: Row;
  index: number;
  meta: Meta;
  view: { kind: 'all' } | { kind: 'sem'; sem: number } | { kind: 'subject'; course: CatalogCourse };
  courses: CatalogCourse[];
  onOpen: () => void;
  onEdit: () => void;
}

const StudentCard = ({ student, index, meta, view, courses, onOpen, onEdit }: CardProps) => {
  const { isHidden, isOwner, canViewMarks } = meta;
  const progress = allSemProgress(student);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`rounded-2xl border-2 border-black p-3.5 sm:p-4 cursor-pointer min-w-0 shadow-[3px_3px_0px_0px_#000] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-none ${
        isOwner ? 'bg-amber-50 border-l-[6px] border-l-[#801618]' : 'bg-white'
      }`}
    >
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        <span className="font-mono text-[10px] font-bold text-gray-400">#{index + 1}</span>
        <span className="px-2 py-0.5 rounded-md bg-gray-100 border border-black font-mono font-black text-xs text-black break-all">
          {student['Seat No']}
        </span>
        {isOwner && <OwnerTag />}
        {isHidden && <HiddenTag label={isOwner ? 'Private' : 'Hidden'} />}
        {isOwner && (
          <button
            onClick={e => {
              e.stopPropagation();
              onEdit();
            }}
            className="ml-auto p-1 px-2 rounded-lg bg-[#801618] text-white border border-black text-[10px] font-black inline-flex items-center gap-1 active:scale-95"
            aria-label="Edit your marks"
          >
            <Pencil size={10} strokeWidth={2.5} />
            <span>Edit</span>
          </button>
        )}
      </div>

      <h3 className="font-black text-sm sm:text-base text-black leading-snug mb-3 break-words">{student['Name']}</h3>

      {!canViewMarks ? (
        <div className="p-3 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-center text-xs font-semibold text-gray-500 flex items-center justify-center gap-2">
          <Lock size={12} className="opacity-70 shrink-0" />
          <span>Marks kept private by student</span>
        </div>
      ) : view.kind === 'sem' ? (
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-1.5">
          {courses.map(c => (
            <div key={c.id} className="p-2 rounded-lg bg-gray-50 border border-black/15 flex items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <p className="font-mono font-bold text-gray-500 text-[10px] uppercase leading-none">{c.code}</p>
                <p className="font-semibold text-gray-800 text-[11px] leading-tight mt-1 break-words">{c.name}</p>
              </div>
              <div className="shrink-0">
                <MarkBadge raw={student[c.id]} compact />
              </div>
            </div>
          ))}
        </div>
      ) : view.kind === 'subject' ? (
        <div className="p-3 bg-rose-50/60 border border-black/20 rounded-xl flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase text-gray-500 font-mono">{view.course.code}</p>
            <p className="text-xs font-bold text-gray-800 leading-tight break-words">{view.course.name}</p>
          </div>
          <div className="shrink-0">
            <MarkBadge raw={student[view.course.id]} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 min-[420px]:grid-cols-4 gap-2">
          {progress.map(p => {
            const t = semTheme(p.sem);
            return (
              <div key={p.sem} className={`p-2 rounded-xl border text-center min-w-0 ${t.chip}`}>
                <span className="block text-[10px] font-black uppercase tracking-wider">Sem {p.sem}</span>
                <span className="block font-mono font-black text-sm mt-0.5">
                  {p.announced}/{p.total}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-3 pt-2 border-t border-black/10 flex items-center justify-between gap-2 text-[11px] font-bold text-gray-500">
        <span>Tap for full breakdown</span>
        <span className="text-[#801618] font-black shrink-0">View →</span>
      </div>
    </div>
  );
};

export const ResultsPortal = ({ onPrefill }: ResultsPortalProps) => {
  const { user, profile } = useAuthStore();
  const isDesktop = useIsDesktop();

  const [data, setData] = useState<Row[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hiddenSeatNos, setHiddenSeatNos] = useState<Set<string>>(new Set());
  const [showAdminPrivateRecords, setShowAdminPrivateRecords] = useState(false);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState<string>(ALL);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' }>({ key: 'Seat No', direction: 'asc' });
  const [selectedStudentModal, setSelectedStudentModal] = useState<Row | null>(null);
  const [modalStartEditing, setModalStartEditing] = useState(false);
  const [isMarksheetsModalOpen, setIsMarksheetsModalOpen] = useState(false);

  const [viewMode, setViewMode] = useState<'cards' | 'table'>(() => {
    if (typeof window === 'undefined') return 'cards';
    const saved = localStorage.getItem('results_view_mode');
    return saved === 'cards' || saved === 'table' ? saved : window.innerWidth < 1024 ? 'cards' : 'table';
  });
  const effectiveView: 'cards' | 'table' = isDesktop ? viewMode : 'cards';

  const changeViewMode = (mode: 'cards' | 'table') => {
    setViewMode(mode);
    localStorage.setItem('results_view_mode', mode);
  };

  const [showDisclaimer, setShowDisclaimer] = useState(() => {
    if (typeof window === 'undefined') return true;
    const t = localStorage.getItem('disclaimer_accepted');
    return !(t && Date.now() - parseInt(t) < 24 * 60 * 60 * 1000);
  });

  const dismissDisclaimer = () => {
    localStorage.setItem('disclaimer_accepted', Date.now().toString());
    setShowDisclaimer(false);
  };

  const isSemView = selected.startsWith(SEM_PREFIX);
  const selectedSem = isSemView ? Number(selected.slice(SEM_PREFIX.length)) : null;
  const selectedCourse = !isSemView && selected !== ALL ? DB_COURSES.find(c => c.id === selected) : undefined;

  const view = useMemo<CardProps['view']>(() => {
    if (selectedSem) return { kind: 'sem', sem: selectedSem };
    if (selectedCourse) return { kind: 'subject', course: selectedCourse };
    return { kind: 'all' };
  }, [selectedSem, selectedCourse]);

  const displayedCourses = useMemo<CatalogCourse[]>(() => {
    if (selectedSem) return DB_COURSES.filter(c => c.sem === selectedSem);
    if (selectedCourse) return [selectedCourse];
    return [];
  }, [selectedSem, selectedCourse]);

  const currentSubjectDoc = useMemo(() => (selectedCourse ? getMarksheetBySubject(selectedCourse.id) : undefined), [selectedCourse]);

  const chooseView = (value: string) => {
    setSelected(value);
    if (value === ALL || value.startsWith(SEM_PREFIX)) setSortConfig({ key: 'Seat No', direction: 'asc' });
    else setSortConfig({ key: value, direction: 'desc' });
  };

  useEffect(() => {
    const mapRows = (rows: RawRow[], hidden: Set<string>, mySeat: string, myHidden: boolean): Row[] => {
      const sectionA = rows.filter(r => SECTION_A_SEATS.has(normalizeSeat(r.seat_no)));
      return sectionA.map(row => {
        const seatNo = normalizeSeat(row.seat_no);
        if (row.is_hidden && seatNo) hidden.add(seatNo);
        const isRowHidden = !!((seatNo && hidden.has(seatNo)) || row.is_hidden || (seatNo === mySeat && myHidden));
        if (isRowHidden && seatNo) hidden.add(seatNo);
        const mapped: Row = { 'Seat No': seatNo, Name: String(row.name ?? ''), is_hidden: isRowHidden };
        DB_COURSES.forEach(c => {
          const v = row[c.id];
          mapped[c.id] = v !== undefined && v !== null && v !== '' ? v : UNANNOUNCED;
        });
        return mapped;
      });
    };

    const fetchResults = async () => {
      try {
        const hidden = new Set<string>();

        const savedHidden = localStorage.getItem('hidden_seats');
        if (savedHidden) {
          try {
            JSON.parse(savedHidden).forEach((s: string) => s && hidden.add(String(s).toUpperCase()));
          } catch {
            localStorage.removeItem('hidden_seats');
          }
        }

        if (profile?.seat_no) {
          const mine = normalizeSeat(profile.seat_no);
          if (profile.show_results_publicly === false) hidden.add(mine);
          else hidden.delete(mine);
          localStorage.setItem('hidden_seats', JSON.stringify(Array.from(hidden)));
        }

        try {
          const { data: profiles } = await supabase.from('profiles').select('seat_no, show_results_publicly');
          if (profiles && Array.isArray(profiles)) {
            (profiles as { seat_no?: string; show_results_publicly?: boolean }[]).forEach(p => {
              if (!p.seat_no) return;
              const s = normalizeSeat(p.seat_no);
              if (p.show_results_publicly === false) hidden.add(s);
              else hidden.delete(s);
            });
            localStorage.setItem('hidden_seats', JSON.stringify(Array.from(hidden)));
          }
        } catch {
          void 0;
        }

        let json: unknown = null;
        try {
          const res = await fetch('/api/results');
          if (res.ok) {
            const text = (await res.text()).trim();
            if (text.startsWith('[') || text.startsWith('{')) json = JSON.parse(text);
          }
        } catch {
          void 0;
        }

        const mySeat = normalizeSeat(profile?.seat_no);
        const myHidden = profile?.show_results_publicly === false;

        if (Array.isArray(json) && json.length > 0) {
          setHiddenSeatNos(hidden);
          setData(mapRows(json as RawRow[], hidden, mySeat, myHidden));
          setIsLoading(false);
          return;
        }

        try {
          const fb = await fetch('/fallback-results.json');
          if (fb.ok) {
            const fbJson = await fb.json();
            if (Array.isArray(fbJson) && fbJson.length > 0) {
              setHiddenSeatNos(hidden);
              setData(mapRows(fbJson as RawRow[], hidden, mySeat, myHidden));
              setIsLoading(false);
              return;
            }
          }
        } catch {
          void 0;
        }

        setData([]);
        setError('No data found or database connection issue.');
      } catch (e) {
        console.error('Failed to load results.', e);
        setError('Could not connect to the database.');
        setData([]);
      }
      setIsLoading(false);
    };

    fetchResults();
  }, [profile?.show_results_publicly, profile?.seat_no]);

  const mySeatNo = normalizeSeat(profile?.seat_no);

  const metaFor = (student: Row): Meta => {
    const seat = normalizeSeat(student['Seat No']);
    const isOwner = !!mySeatNo && seat === mySeatNo;
    const isHidden = !!((seat && hiddenSeatNos.has(seat)) || student.is_hidden || (isOwner && profile?.show_results_publicly === false));
    const canViewMarks = !isHidden || isOwner || (!!profile?.is_admin && showAdminPrivateRecords);
    return { isHidden, isOwner, canViewMarks };
  };

  const openStudent = (student: Row, editing = false) => {
    setSelectedStudentModal({ ...student, is_hidden: metaFor(student).isHidden });
    setModalStartEditing(editing);
  };

  const closeStudent = () => {
    setSelectedStudentModal(null);
    setModalStartEditing(false);
  };

  const handleMarksUpdated = (seatNo: string, updated: Record<string, unknown>) => {
    const target = normalizeSeat(seatNo);
    const normalized: Record<string, unknown> = {};
    Object.entries(updated).forEach(([k, v]) => {
      normalized[k] = v === null || v === undefined || v === '' ? UNANNOUNCED : v;
    });
    setData(prev => prev.map(s => (normalizeSeat(s['Seat No']) === target ? { ...s, ...normalized } : s)));
    setSelectedStudentModal(prev => (prev && normalizeSeat(prev['Seat No']) === target ? { ...prev, ...normalized } : prev));
  };

  const handleSort = (key: string) => {
    setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }));
  };

  const visibleStudents = useMemo(() => {
    let rows = [...data];
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        r => String(r['Seat No'] ?? '').toLowerCase().includes(q) || String(r['Name'] ?? '').toLowerCase().includes(q)
      );
    }
    const dir = sortConfig.direction === 'asc' ? 1 : -1;
    rows.sort((a, b) => {
      if (sortConfig.key === 'Name' || sortConfig.key === 'Seat No') {
        const av = String(a[sortConfig.key] ?? '').toLowerCase();
        const bv = String(b[sortConfig.key] ?? '').toLowerCase();
        return av < bv ? -dir : av > bv ? dir : 0;
      }
      const am = parseMark(a[sortConfig.key]);
      const bm = parseMark(b[sortConfig.key]);
      if (am === null && bm === null) return 0;
      if (am === null) return 1;
      if (bm === null) return -1;
      return (am - bm) * dir;
    });
    return rows;
  }, [data, searchQuery, sortConfig]);

  const searchedSingle = visibleStudents.length === 1 && searchQuery.trim() !== '';

  const pillBase = 'px-0.5 py-2 rounded-xl text-center whitespace-nowrap text-[11px] sm:text-xs font-black border-2 border-black transition-transform active:scale-95 shadow-[2px_2px_0px_0px_#000]';

  return (
    <section id="results" className="pt-6 sm:pt-14 pb-12 relative">
      <AnimatePresence>
        {showDisclaimer && (
          <div className={`fixed inset-0 ${POPUP_Z} flex items-center justify-center p-3 sm:p-4 overflow-y-auto`}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={dismissDisclaimer}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="relative w-full max-w-md bg-white border-2 border-black rounded-2xl shadow-[6px_6px_0px_0px_#801618] p-5 sm:p-8 text-center flex flex-col items-center my-auto"
            >
              <div className="bg-surfaceHighlight p-3.5 rounded-sm border-2 border-black shadow-[3px_3px_0px_0px_#000] mb-4">
                <AlertTriangle className="text-black w-8 h-8" />
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-textMain uppercase tracking-tight mb-3">Important Disclaimer</h3>
              <p className="text-textMuted text-sm font-medium leading-relaxed mb-5 border-l-4 border-black pl-3.5 text-left">
                Results shown here were compiled through automated extraction and manual entry.
                <span className="block mt-3 font-bold text-black bg-rose-100 border-2 border-black p-3">
                  This data is unofficial and may be incomplete or contain errors.
                </span>
                <span className="block mt-3">Always check your official transcript from the university for authoritative results.</span>
              </p>
              <button
                onClick={dismissDisclaimer}
                className="w-full py-3.5 px-6 bg-[#801618] hover:bg-[#9b1b1e] text-white font-black rounded-md border-2 border-black shadow-[3px_3px_0px_0px_#000] active:translate-y-0.5"
              >
                I Understand & Accept
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="mb-6 sm:mb-8">
        <button
          onClick={() => (window.location.hash = '')}
          className="group inline-flex items-center gap-2 mb-5 px-4 py-2 bg-black text-white hover:bg-[#801618] rounded-sm font-black uppercase tracking-wider text-xs border-2 border-black shadow-[3px_3px_0px_0px_rgba(230,180,0,1)]"
        >
          <ArrowLeft size={15} className="group-hover:-translate-x-1 transition-transform" />
          <span>Back</span>
        </button>

        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl border-2 border-black bg-surfaceHighlight shrink-0">
            <FileText className="text-black w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-2xl sm:text-4xl font-extrabold text-black tracking-tight leading-tight">Results Portal</h2>
              <button
                onClick={() => setShowDisclaimer(true)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-[#801618] hover:bg-rose-50 shrink-0"
                aria-label="Show disclaimer"
              >
                <Info size={18} />
              </button>
            </div>
            <p className="text-textMuted font-medium text-sm mt-0.5">Marks by student, semester or course</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-4">
          <button
            onClick={() => setIsMarksheetsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-[#801618] text-white hover:bg-[#9b1b1e] border-2 border-black shadow-[2px_2px_0px_0px_#000] active:scale-95"
          >
            <FileText size={13} strokeWidth={2.5} />
            <span>Official Marksheets</span>
          </button>
          {profile?.is_admin && (
            <button
              onClick={() => setShowAdminPrivateRecords(v => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-black border-2 border-black shadow-[2px_2px_0px_0px_#000] active:scale-95 ${
                showAdminPrivateRecords ? 'bg-red-500 text-white' : 'bg-white text-black'
              }`}
            >
              <Lock size={12} />
              <span>{showAdminPrivateRecords ? 'Admin: private shown' : 'Public view'}</span>
            </button>
          )}
        </div>
        {error && <p className="text-red-600 text-sm mt-3 font-medium">{error}</p>}
      </div>

      <div className="bg-white border-2 border-black rounded-2xl p-3 sm:p-6 shadow-[4px_4px_0px_0px_#000] min-w-0">
        <div className="mb-4 p-3.5 bg-rose-50 border-2 border-black rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[2px_2px_0px_0px_#000]">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#801618] border-2 border-black flex items-center justify-center shrink-0">
              <Lock size={14} className="text-white" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-black text-black">Student privacy</h4>
              <p className="text-xs text-gray-600 font-medium leading-snug mt-0.5">
                Sign in and turn off “Privacy & Results Visibility” in your Profile to hide your marks.
              </p>
            </div>
          </div>
          <button
            onClick={() => (window.location.hash = 'profile')}
            className="px-3.5 py-2 bg-black text-white font-black text-xs rounded-xl border border-black shrink-0 active:scale-95 shadow-[2px_2px_0px_0px_#801618]"
          >
            Manage Privacy
          </button>
        </div>

        {user && profile?.seat_no && (
          <div className="mb-4 p-3.5 bg-amber-50 border-2 border-black rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[2px_2px_0px_0px_#000]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-black text-black">
                  Your seat: <span className="font-mono text-[#801618] break-all">{profile.seat_no}</span>
                </h4>
                <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-400">
                  Signed in
                </span>
              </div>
              <p className="text-xs text-gray-700 font-medium mt-0.5">Update your subject marks directly from here.</p>
            </div>
            <button
              onClick={() => {
                const mine = data.find(s => normalizeSeat(s['Seat No']) === mySeatNo);
                if (mine) openStudent(mine, true);
              }}
              className="px-4 py-2.5 bg-[#801618] hover:bg-[#9b1b1e] text-white font-black text-xs rounded-xl border-2 border-black shrink-0 active:scale-95 shadow-[2px_2px_0px_0px_#000] inline-flex items-center justify-center gap-2"
            >
              <Pencil size={13} strokeWidth={2.5} />
              <span>Edit My Marks</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-4">
          <div className="relative min-w-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
            <input
              type="search"
              placeholder="Search name or seat no."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              aria-label="Search by name or seat number"
              className="w-full h-12 pl-11 pr-3 rounded-xl border-2 border-black bg-white text-black outline-none focus:ring-2 focus:ring-[#801618] font-medium text-base sm:text-sm placeholder:text-gray-400"
            />
          </div>

          <div className="relative min-w-0">
            <select
              value={selected}
              onChange={e => chooseView(e.target.value)}
              aria-label="Choose semester or course"
              className="w-full h-12 pl-3.5 pr-10 rounded-xl border-2 border-black bg-white text-black outline-none focus:ring-2 focus:ring-[#801618] font-semibold appearance-none cursor-pointer text-base sm:text-sm truncate"
            >
              <option value={ALL}>All semesters</option>
              <optgroup label="Whole semester">
                {DB_SEMESTERS.map(({ sem }) => (
                  <option key={sem} value={`${SEM_PREFIX}${sem}`}>
                    Semester {sem}
                  </option>
                ))}
              </optgroup>
              {DB_SEMESTERS.map(({ sem, courses }) => (
                <optgroup key={sem} label={`Semester ${sem} courses`}>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5 pointer-events-none" />
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2 mb-4">
          <button onClick={() => chooseView(ALL)} className={`${pillBase} ${selected === ALL ? 'bg-black text-white' : 'bg-white text-black'}`}>
            All
          </button>
          {DB_SEMESTERS.map(({ sem }) => {
            const active = selected === `${SEM_PREFIX}${sem}`;
            return (
              <button
                key={sem}
                onClick={() => chooseView(`${SEM_PREFIX}${sem}`)}
                className={`${pillBase} ${active ? 'bg-[#801618] text-white' : semTheme(sem).pill}`}
              >
                Sem {sem}
              </button>
            );
          })}
        </div>

        {selectedCourse && (
          <div className="mb-4 flex items-center gap-2 text-xs font-bold text-gray-700 min-w-0">
            <span className="shrink-0">Showing</span>
            <button
              onClick={() => chooseView(ALL)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-rose-100 text-[#801618] border-2 border-[#801618] min-w-0"
              aria-label={`Clear ${selectedCourse.code} filter`}
            >
              <span className="truncate">{selectedCourse.code} · {selectedCourse.name}</span>
              <X size={12} strokeWidth={3} className="shrink-0" />
            </button>
          </div>
        )}

        {currentSubjectDoc ? (
          <div className="mb-4 flex items-center justify-between gap-3 px-3.5 py-2.5 bg-rose-50 border-2 border-black rounded-xl shadow-[2px_2px_0px_0px_#000]">
            <div className="flex items-center gap-2 min-w-0">
              <FileText size={14} className="text-[#801618] shrink-0" strokeWidth={2.5} />
              <span className="text-xs font-bold text-gray-800 truncate">Official marksheet for {currentSubjectDoc.code}</span>
            </div>
            <a
              href={currentSubjectDoc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#801618] text-white rounded-lg text-[11px] font-black border border-black shrink-0 active:scale-95"
            >
              <ExternalLink size={11} strokeWidth={2.5} />
              <span>Open {currentSubjectDoc.fileType.toUpperCase()}</span>
            </a>
          </div>
        ) : selectedSem ? (
          <div className="mb-4 flex items-center justify-between gap-3 px-3.5 py-2.5 bg-rose-50 border-2 border-black rounded-xl shadow-[2px_2px_0px_0px_#000]">
            <div className="flex items-center gap-2 min-w-0">
              <FileText size={14} className="text-[#801618] shrink-0" strokeWidth={2.5} />
              <span className="text-xs font-bold text-gray-800 truncate">Sem {selectedSem} courses</span>
            </div>
            <button
              onClick={() => setIsMarksheetsModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#801618] text-white rounded-lg text-[11px] font-black border border-black shrink-0 active:scale-95"
            >
              <ExternalLink size={11} strokeWidth={2.5} />
              <span>Marksheets</span>
            </button>
          </div>
        ) : null}

        {searchedSingle ? (
          <StudentResultCard
            key={visibleStudents[0]['Seat No']}
            student={{ ...visibleStudents[0], is_hidden: metaFor(visibleStudents[0]).isHidden }}
            onPrefill={onPrefill}
            onMarksUpdated={handleMarksUpdated}
          />
        ) : (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-4 p-2.5 bg-surfaceHighlight border-2 border-black rounded-xl">
              {isDesktop ? (
                <div className="inline-flex items-center gap-1 p-0.5 bg-gray-200 border border-black rounded-lg w-fit">
                  {(['cards', 'table'] as const).map(mode => (
                    <button
                      key={mode}
                      onClick={() => changeViewMode(mode)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-black ${
                        viewMode === mode ? 'bg-[#801618] text-white' : 'text-gray-700 hover:text-black'
                      }`}
                    >
                      {mode === 'cards' ? <LayoutGrid size={13} strokeWidth={2.5} /> : <TableIcon size={13} strokeWidth={2.5} />}
                      <span>{mode === 'cards' ? 'Cards' : 'Table'}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <span className="font-mono font-black text-xs text-black">{visibleStudents.length} students</span>
              )}

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-3 gap-y-2 text-[11px] font-bold text-gray-700">
                <label className="inline-flex items-center gap-1.5">
                  <span className="text-gray-500">Sort</span>
                  <select
                    value={sortConfig.key}
                    onChange={e => setSortConfig({ key: e.target.value, direction: e.target.value === 'Seat No' || e.target.value === 'Name' ? 'asc' : 'desc' })}
                    className="bg-white border border-black rounded px-2 py-1.5 font-bold text-xs cursor-pointer"
                  >
                    <option value="Seat No">Seat number</option>
                    <option value="Name">Name</option>
                    {selectedCourse && <option value={selectedCourse.id}>Marks</option>}
                  </select>
                </label>
                <button
                  onClick={() => setSortConfig(s => ({ ...s, direction: s.direction === 'asc' ? 'desc' : 'asc' }))}
                  className="px-2.5 py-1.5 rounded border border-black bg-white text-xs font-black shadow-[1px_1px_0px_0px_#000] active:scale-95"
                  aria-label="Toggle sort direction"
                >
                  {sortConfig.direction === 'desc' ? '↓ High' : '↑ Low'}
                </button>
                {isDesktop && <span className="font-mono font-black text-black">{visibleStudents.length} students</span>}
              </div>
            </div>

            {isLoading ? (
              <div className="p-10 text-center text-textMuted font-medium bg-white rounded-2xl border-2 border-black">
                <div className="animate-spin w-9 h-9 border-4 border-black border-t-[#801618] rounded-full mx-auto mb-3" />
                Loading results...
              </div>
            ) : visibleStudents.length === 0 ? (
              <div className="p-8 text-center text-textMuted font-medium bg-white rounded-2xl border-2 border-black break-words">
                {searchQuery ? `No results match “${searchQuery}”.` : 'No results available yet.'}
              </div>
            ) : effectiveView === 'cards' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                {visibleStudents.map((student, index) => (
                  <StudentCard
                    key={student['Seat No']}
                    student={student}
                    index={index}
                    meta={metaFor(student)}
                    view={view}
                    courses={displayedCourses}
                    onOpen={() => openStudent(student)}
                    onEdit={() => openStudent(student, true)}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-black bg-white overflow-hidden">
                <div className="overflow-x-auto max-h-[75vh] overflow-y-auto">
                  <table className="w-full text-left border-separate border-spacing-0">
                    <thead className="sticky top-0 z-20">
                      <tr className="bg-surfaceHighlight text-xs text-textMuted">
                        <th className="px-2 py-3 text-center w-10 border-b-2 border-black bg-surfaceHighlight">#</th>
                        <th className="px-2.5 py-3 border-b-2 border-black bg-surfaceHighlight cursor-pointer whitespace-nowrap" onClick={() => handleSort('Seat No')}>
                          <span className="inline-flex items-center gap-1">Seat No <SortIcon active={sortConfig.key === 'Seat No'} dir={sortConfig.direction} /></span>
                        </th>
                        <th className="px-2.5 py-3 border-b-2 border-black bg-surfaceHighlight cursor-pointer min-w-[150px]" onClick={() => handleSort('Name')}>
                          <span className="inline-flex items-center gap-1">Student <SortIcon active={sortConfig.key === 'Name'} dir={sortConfig.direction} /></span>
                        </th>
                        {view.kind === 'all'
                          ? DB_SEMESTERS.map(({ sem }) => (
                              <th key={sem} className={`p-3 border-b-2 border-black text-center whitespace-nowrap ${semTheme(sem).head}`}>
                                Sem {sem}
                              </th>
                            ))
                          : displayedCourses.map(c => (
                              <th
                                key={c.id}
                                className={`px-2 py-3 border-b-2 border-black text-right cursor-pointer ${semTheme(c.sem).head}`}
                                onClick={() => handleSort(c.id)}
                              >
                                <span className="inline-flex flex-col items-end gap-0.5">
                                  <span className="inline-flex items-center gap-1 font-black" title={c.name}>
                                    {c.code} <SortIcon active={sortConfig.key === c.id} dir={sortConfig.direction} />
                                  </span>
                                  <span className="hidden xl:block text-[11px] font-semibold max-w-[96px] truncate" title={c.name}>
                                    {c.name}
                                  </span>
                                </span>
                              </th>
                            ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visibleStudents.map((student, index) => {
                        const meta = metaFor(student);
                        const progress = allSemProgress(student);
                        return (
                          <tr
                            key={student['Seat No']}
                            onClick={() => openStudent(student)}
                            className={`cursor-pointer hover:bg-rose-50/60 ${meta.isOwner ? 'bg-amber-50' : ''}`}
                          >
                            <td className="px-2 py-3 text-center text-xs text-gray-500 border-b border-black/10">{index + 1}</td>
                            <td className="px-2.5 py-3 font-mono text-xs font-bold border-b border-black/10 whitespace-nowrap">{student['Seat No']}</td>
                            <td className="px-2.5 py-3 text-sm font-semibold border-b border-black/10">
                              <span className="inline-flex flex-wrap items-center gap-1.5">
                                <span>{student['Name']}</span>
                                {meta.isOwner && <OwnerTag />}
                                {meta.isHidden && <HiddenTag />}
                              </span>
                            </td>
                            {view.kind === 'all'
                              ? progress.map(p => (
                                  <td key={p.sem} className="p-3 text-center border-b border-black/10">
                                    {meta.canViewMarks ? (
                                      <span className={`inline-block font-mono font-black text-xs px-2 py-0.5 rounded border ${semTheme(p.sem).chip}`}>
                                        {p.announced}/{p.total}
                                      </span>
                                    ) : (
                                      <Lock size={12} className="inline text-gray-400" />
                                    )}
                                  </td>
                                ))
                              : displayedCourses.map(c => (
                                  <td key={c.id} className="px-2 py-3 text-right border-b border-black/10 whitespace-nowrap">
                                    {meta.canViewMarks ? <MarkBadge raw={student[c.id]} compact /> : <HiddenTag />}
                                  </td>
                                ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedStudentModal && (
          <div className={`fixed inset-0 ${POPUP_Z} flex items-center justify-center p-2 sm:p-6`}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeStudent}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              transition={{ type: 'spring', duration: 0.35 }}
              className="relative w-full max-w-2xl max-h-[94vh] flex flex-col bg-surfaceHighlight border-2 border-black rounded-2xl overflow-hidden shadow-[6px_6px_0px_0px_#801618]"
            >
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white border-b-2 border-black shrink-0">
                <span className="text-xs font-black uppercase tracking-wider text-gray-600">Student result</span>
                <button
                  onClick={closeStudent}
                  className="p-1.5 bg-[#801618] hover:bg-[#9b1b1e] text-white rounded-full border-2 border-black active:scale-95"
                  aria-label="Close student card"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="overflow-y-auto overscroll-contain p-3 sm:p-5 flex-1 min-h-0">
                <StudentResultCard
                  key={`${selectedStudentModal['Seat No']}-${modalStartEditing}`}
                  student={selectedStudentModal}
                  initialIsEditing={modalStartEditing}
                  onMarksUpdated={handleMarksUpdated}
                  onPrefill={(s1, s2, s3, s4) => {
                    closeStudent();
                    onPrefill?.(s1, s2, s3, s4);
                  }}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <OfficialMarksheetsModal isOpen={isMarksheetsModalOpen} onClose={() => setIsMarksheetsModalOpen(false)} />
    </section>
  );
};
