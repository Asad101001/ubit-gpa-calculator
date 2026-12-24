import { useState } from 'react';
import { motion, type Variants } from 'framer-motion';
import { toast } from 'react-hot-toast';
import {
  Code2, Cpu, Binary, BookOpen, MessageSquare, Sparkles, Plus, Minus,
  GraduationCap, Award, BookMarked, Trophy, Database,
  Briefcase, Network, Smartphone, ChevronDown
} from 'lucide-react';

import {
  getGradePoint,
  SEM1_COURSES,
  SEM2_COURSES,
  SEM3_COURSES,
  SEM4_COURSES,
  SEM5_COURSES
} from '../lib/utils';
import { validateMarks } from '../lib/validation';
import { TentativeCGPA } from './TentativeCGPA';

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.99 },
  show: {
    opacity: 1, y: 0, scale: 1,
    transition: { type: 'spring', stiffness: 280, damping: 24 }
  }
};

const getCourseIcon = (courseCode: string, type: string) => {
  if (courseCode === 'CS-452') return Database;
  if (courseCode === 'CS-354' || courseCode === 'CS-454' || courseCode === 'CS-455' || courseCode === 'CS-553') return Cpu;
  if (courseCode === 'CS-458') return Briefcase;
  if (courseCode === 'CS-460') return Network;
  if (courseCode === 'CS-575') return Smartphone;
  if (courseCode === 'CS-551') return Sparkles;
  if (courseCode === 'CS-456' || type === 'Math') return Binary;
  if (type === 'Programming') return Code2;
  if (courseCode === 'CS-359' || courseCode === 'CS-360') return MessageSquare;
  if (courseCode === 'CS-361' || courseCode === 'CS-362' || courseCode === 'CS-461' || courseCode === 'CS-462' || courseCode === 'CS-559') return BookOpen;
  return Sparkles;
};

export const CourseSelect = ({ course, value, onChange }: any) => {
  const gp = getGradePoint(typeof value === 'number' ? value : 0);
  const IconComponent = getCourseIcon(course.code, course.type);

  const handleDirectChange = (raw: string) => {
    if (raw === '') {
      onChange('');
      return;
    }
    const validation = validateMarks(raw);
    if (validation.isValid) {
      onChange(validation.parsed);
    } else {
      toast.error(validation.error || 'Marks must be between 0 and 100', { id: 'marks-validation-err' });
    }
  };

  return (
    <div className="group flex flex-col p-2.5 sm:p-3 rounded-xl hover:bg-surface/60 border border-black/10 hover:border-black/30 transition-colors gap-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2.5 sm:gap-3.5 flex-1 min-w-0">
          <div className="flex flex-col items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-lg bg-surface border border-black text-black group-hover:bg-[#801618] group-hover:text-white transition-colors shrink-0">
            <IconComponent size={14} className="mb-0.5" strokeWidth={2.25} />
            <span className="text-xs font-black font-mono tracking-tight leading-none">{course.code.split('-')[1]}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-textMain group-hover:text-black transition-colors text-[13px] sm:text-sm leading-tight flex items-center">
              <span className="line-clamp-2 w-full pr-1">{course.name}</span>
            </div>
            <div className="flex items-start gap-1.5 text-xs font-medium text-textMuted mt-0.5">
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-mono font-bold bg-gray-100 text-gray-700 border border-gray-300 shrink-0">
                {course.credits} Cr
              </span>
              <div className="flex flex-col min-w-0 leading-tight pt-0.5">
                <span className="truncate">{course.instructor}</span>
                {course.subInstructor && (
                  <span className="text-xs text-gray-500 font-normal truncate mt-0.5">{course.subInstructor}</span>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 shrink-0 w-full sm:w-auto mt-1 sm:mt-0">
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => {
                const val = typeof value === 'number' ? value : 0;
                if (val > 0) onChange(val - 1);
              }}
              aria-label={`Decrease marks for ${course.name}`}
              className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-l-lg bg-gray-100 hover:bg-[#801618] hover:text-white border-2 border-black border-r-0 text-black font-black text-sm active:bg-[#9b1b1e] transition-colors select-none touch-manipulation"
            >
              <Minus size={14} strokeWidth={3} />
            </button>
            <input
              type="number"
              min="0"
              max="100"
              value={value === '' ? '' : value}
              onChange={(e) => handleDirectChange(e.target.value)}
              onWheel={(e) => e.currentTarget.blur()}
              placeholder="0"
              aria-label={`Marks for ${course.name}`}
              className="w-14 h-10 sm:h-9 bg-white text-black py-0 px-1 border-y-2 border-black font-mono font-black text-base sm:text-sm focus:outline-none placeholder:text-gray-400 text-center touch-manipulation"
            />
            <button
              type="button"
              onClick={() => {
                const val = typeof value === 'number' ? value : 0;
                if (val < 100) onChange(val + 1);
              }}
              aria-label={`Increase marks for ${course.name}`}
              className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-r-lg bg-gray-100 hover:bg-[#801618] hover:text-white border-2 border-black border-l-0 text-black font-black text-sm active:bg-[#9b1b1e] transition-colors select-none touch-manipulation"
            >
              <Plus size={14} strokeWidth={3} />
            </button>
          </div>
          <div className="w-14 h-10 sm:h-9 text-center rounded-lg bg-rose-50/70 border border-black font-mono font-black text-black flex flex-col justify-center">
            <span className="text-xs uppercase tracking-wider text-gray-600 leading-none">{value === '' ? '-' : gp.toFixed(1)}</span>
          </div>
        </div>
      </div>

      <div className="w-full px-0.5">
        <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden relative">
          <div
            style={{ width: `${value === '' ? 0 : Math.min(100, Math.max(0, Number(value)))}%` }}
            className={`absolute top-0 left-0 h-full rounded-full transition-all duration-300 ${
              typeof value === 'number' && value >= 85 ? 'bg-emerald-500' :
              typeof value === 'number' && value >= 80 ? 'bg-green-600' :
              typeof value === 'number' && value >= 70 ? 'bg-blue-600' :
              typeof value === 'number' && value >= 60 ? 'bg-gray-500' :
              typeof value === 'number' && value >= 50 ? 'bg-amber-500' :
              typeof value === 'number' && value >= 35 ? 'bg-red-700' : 'bg-[#ff0033]'
            }`}
          />
        </div>
      </div>
    </div>
  );
};

interface SemStats {
  gpa: string;
  totalQP: number;
  totalCredits: number;
  filledCount: number;
  isComplete: boolean;
}

interface SemesterCardProps {
  sem: number;
  numLabel: string;
  title: string;
  icon: any;
  badgeText?: string;
  badgeClass?: string;
  accentBg?: string;
  pillBg?: string;
  cardClass?: string;
  courses: any[];
  grades: Record<string, number | ''> | undefined;
  setGrades: ((updater: (prev: any) => any) => void) | undefined;
  stats: SemStats;
  isOpen: boolean;
  onToggle: () => void;
}

const SemesterCard = ({
  sem,
  numLabel,
  title,
  icon: Icon,
  badgeText,
  badgeClass = 'bg-[#801618] text-white',
  accentBg = 'bg-[#801618]',
  pillBg = 'bg-rose-50/90',
  cardClass = '',
  courses,
  grades,
  setGrades,
  stats,
  isOpen,
  onToggle,
}: SemesterCardProps) => {
  const displayGpa = stats.filledCount > 0 ? (stats.isComplete ? stats.gpa : `${stats.gpa}*`) : '—';

  return (
    <motion.div
      id={`calc-sem-${sem}`}
      variants={itemVariants}
      className={`glass rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 relative overflow-hidden flex flex-col justify-between scroll-mt-24 ${cardClass}`}
    >
      <div>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="w-full flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl ${accentBg} border-2 border-black flex items-center justify-center font-mono text-base font-black text-white shadow-[2px_2px_0px_0px_#000] shrink-0`}>
              {numLabel}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black text-textMain tracking-tight">{title}</h2>
                <Icon size={16} className="text-[#801618] hidden sm:inline shrink-0" />
                {badgeText && (
                  <span className={`inline-flex items-center gap-1 text-xs font-mono font-bold px-2 py-0.5 rounded border border-black uppercase tracking-wider ${badgeClass}`}>
                    {badgeText}
                  </span>
                )}
              </div>
              <p className="text-xs font-mono font-bold text-textMuted uppercase tracking-wider mt-0.5">
                {stats.filledCount}/6 Courses · {stats.totalCredits}/18 Cr
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="px-2.5 py-1 rounded-lg bg-black text-white font-mono font-black text-sm sm:text-base">
              {displayGpa}
            </div>
            <ChevronDown
              size={20}
              className={`text-textMain transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            />
          </div>
        </button>

        {isOpen && (
          <div className="space-y-2 mt-4 pt-4 border-t border-black/15">
            {courses.map((course) => (
              <CourseSelect
                key={course.code}
                course={course}
                value={grades ? grades[course.code] : ''}
                onChange={(val: number | '') => setGrades && setGrades((prev: any) => ({ ...prev, [course.code]: val }))}
              />
            ))}
          </div>
        )}
      </div>

      {isOpen && (
        <div className={`mt-4 pt-3 flex items-center justify-between ${pillBg} p-3 rounded-xl border border-black`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-7 h-7 rounded-lg ${accentBg} border border-black flex items-center justify-center font-mono font-black text-xs text-white`}>
              {numLabel}
            </div>
            <div>
              <span className="text-xs font-black uppercase text-black tracking-wide">Semester {sem} GPA</span>
              <p className="text-xs font-bold text-gray-600">{stats.filledCount} of 6 courses ({stats.totalCredits}/18 Cr)</p>
            </div>
          </div>
          <div className="px-3 py-1 rounded-lg bg-black text-white font-mono font-black text-base sm:text-lg">
            {displayGpa}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export const Calculator = ({
  sem1Grades, setSem1Grades,
  sem2Grades, setSem2Grades,
  sem3Grades, setSem3Grades,
  sem4Grades, setSem4Grades,
  sem5Grades, setSem5Grades,
  cgpa,
}: any) => {
  // Collapse older semesters by default so mobile scroll stays compact; Sem 4 opens first.
  const [openSems, setOpenSems] = useState<Record<number, boolean>>({
    1: false,
    2: false,
    3: false,
    4: true,
    5: false,
  });

  const toggleSem = (sem: number) => {
    setOpenSems(prev => ({ ...prev, [sem]: !prev[sem] }));
  };

  const jumpToSem = (sem: number) => {
    setOpenSems(prev => ({ ...prev, [sem]: true }));
    requestAnimationFrame(() => {
      document.getElementById(`calc-sem-${sem}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const getSemStats = (courses: any[], grades: Record<string, number | ''> | undefined): SemStats => {
    let totalQP = 0;
    let totalCredits = 0;
    let filledCount = 0;
    if (grades) {
      courses.forEach(c => {
        const val = grades[c.code];
        if (typeof val === 'number' && !isNaN(val)) {
          totalQP += getGradePoint(val) * c.credits;
          totalCredits += c.credits;
          filledCount++;
        }
      });
    }
    const gpa = totalCredits > 0 ? (totalQP / totalCredits).toFixed(2) : '—';
    const isComplete = filledCount === courses.length;
    return { gpa, totalQP, totalCredits, filledCount, isComplete };
  };

  const s1Stats = getSemStats(SEM1_COURSES, sem1Grades);
  const s2Stats = getSemStats(SEM2_COURSES, sem2Grades);
  const s3Stats = getSemStats(SEM3_COURSES, sem3Grades);
  const s4Stats = getSemStats(SEM4_COURSES, sem4Grades);
  const s5Stats = getSemStats(SEM5_COURSES, sem5Grades);

  const totalCompletedCr = s1Stats.totalCredits + s2Stats.totalCredits + s3Stats.totalCredits + s4Stats.totalCredits + s5Stats.totalCredits;
  const totalCompletedCount = s1Stats.filledCount + s2Stats.filledCount + s3Stats.filledCount + s4Stats.filledCount + s5Stats.filledCount;

  const isConcrete = (
    s1Stats.filledCount === 6 && s2Stats.filledCount === 6 && (
      (s3Stats.filledCount === 0 && s4Stats.filledCount === 0 && s5Stats.filledCount === 0) ||
      (s3Stats.filledCount === 6 && s4Stats.filledCount === 0 && s5Stats.filledCount === 0) ||
      (s3Stats.filledCount === 6 && s4Stats.filledCount === 6 && s5Stats.filledCount === 0) ||
      (s3Stats.filledCount === 6 && s4Stats.filledCount === 6 && s5Stats.filledCount === 6)
    )
  );
  const partialSem = ([[3, s3Stats], [4, s4Stats], [5, s5Stats]] as const)
    .filter(([, st]) => st.filledCount > 0 && st.filledCount < 6)
    .map(([n]) => n)
    .pop() ?? null;
  const missingCount = (s1Stats.filledCount < 6 ? 6 - s1Stats.filledCount : 0) +
                       (s2Stats.filledCount < 6 ? 6 - s2Stats.filledCount : 0);

  const allStats = [
    { sem: 1, label: 'S1', gpa: s1Stats.filledCount > 0 ? s1Stats.gpa : '—' },
    { sem: 2, label: 'S2', gpa: s2Stats.filledCount > 0 ? s2Stats.gpa : '—' },
    { sem: 3, label: 'S3', gpa: s3Stats.filledCount > 0 ? s3Stats.gpa : '—' },
    { sem: 4, label: 'S4', gpa: s4Stats.filledCount > 0 ? s4Stats.gpa : '—' },
    { sem: 5, label: 'S5', gpa: s5Stats.filledCount > 0 ? s5Stats.gpa : '—' },
  ];

  const allExpanded = Object.values(openSems).every(Boolean);

  return (
    <div className="space-y-4 sm:space-y-6 relative z-10">
      {/* ── STICKY SGPA / CGPA SUMMARY BAR ── */}
      <div className="sticky top-2 z-30 rounded-2xl bg-white/95 backdrop-blur-md border-2 border-black shadow-[3px_3px_0px_0px_#000] p-2.5 sm:px-4 sm:py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="px-2.5 py-1 rounded-lg bg-[#801618] text-white border border-black font-mono font-black text-sm sm:text-base">
            CGPA {cgpa}
          </div>
          <span className="text-xs font-bold text-gray-700 hidden sm:inline">
            {totalCompletedCr}/90 Cr
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {allStats.map(({ sem, label, gpa }) => (
            <button
              key={sem}
              type="button"
              onClick={() => jumpToSem(sem)}
              className={`px-2 py-1 rounded-lg border border-black font-mono text-xs font-bold transition-colors shrink-0 ${
                openSems[sem]
                  ? 'bg-black text-white'
                  : 'bg-gray-100 text-black hover:bg-gray-200'
              }`}
              title={`Jump to Semester ${sem}`}
            >
              {label}: {gpa}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !allExpanded;
            setOpenSems({ 1: next, 2: next, 3: next, 4: next, 5: next });
          }}
          className="px-2.5 py-1 rounded-lg border border-black bg-rose-50 hover:bg-rose-100 text-xs font-black text-black shrink-0"
        >
          {allExpanded ? 'Collapse All' : 'Expand All'}
        </button>
      </div>

      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-50px' }}
        className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6 relative z-10 items-start"
        variants={{
          hidden: { opacity: 0 },
          show: { opacity: 1, transition: { staggerChildren: 0.04, delayChildren: 0.05 } }
        }}
      >
        <SemesterCard
          sem={1}
          numLabel="01"
          title="Semester One"
          icon={GraduationCap}
          courses={SEM1_COURSES}
          grades={sem1Grades}
          setGrades={setSem1Grades}
          stats={s1Stats}
          isOpen={openSems[1]}
          onToggle={() => toggleSem(1)}
        />
        <SemesterCard
          sem={2}
          numLabel="02"
          title="Semester Two"
          icon={Award}
          courses={SEM2_COURSES}
          grades={sem2Grades}
          setGrades={setSem2Grades}
          stats={s2Stats}
          isOpen={openSems[2]}
          onToggle={() => toggleSem(2)}
        />
        <SemesterCard
          sem={3}
          numLabel="03"
          title="Semester Three"
          icon={BookMarked}
          courses={SEM3_COURSES}
          grades={sem3Grades}
          setGrades={setSem3Grades}
          stats={s3Stats}
          isOpen={openSems[3]}
          onToggle={() => toggleSem(3)}
        />
        <SemesterCard
          sem={4}
          numLabel="04"
          title="Semester Four"
          icon={Database}
          badgeText="In Progress"
          badgeClass="bg-[#801618] text-white"
          cardClass="border-2 border-[#801618]/50"
          courses={SEM4_COURSES}
          grades={sem4Grades}
          setGrades={setSem4Grades}
          stats={s4Stats}
          isOpen={openSems[4]}
          onToggle={() => toggleSem(4)}
        />
        <SemesterCard
          sem={5}
          numLabel="05"
          title="Semester Five"
          icon={Sparkles}
          badgeText="Upcoming"
          badgeClass="bg-amber-400 text-black"
          accentBg="bg-purple-700"
          pillBg="bg-purple-50/90"
          cardClass="xl:col-span-2 max-w-3xl mx-auto w-full"
          courses={SEM5_COURSES}
          grades={sem5Grades}
          setGrades={setSem5Grades}
          stats={s5Stats}
          isOpen={openSems[5]}
          onToggle={() => toggleSem(5)}
        />

        {/* ── OVERALL CUMULATIVE CGPA PILL ── */}
        <motion.div
          variants={itemVariants}
          className="xl:col-span-2 max-w-4xl mx-auto w-full p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-[#801618] border-2 border-black shadow-[4px_4px_0px_0px_#000] flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-black text-white flex items-center justify-center border-2 border-black flex-shrink-0">
              <Trophy size={22} strokeWidth={2.5} />
            </div>
            <div className="text-center sm:text-left">
              <div className="flex items-center gap-2 justify-center sm:justify-start">
                <span className="text-sm sm:text-base font-black text-white uppercase tracking-tight">
                  Cumulative CGPA
                </span>
                {isConcrete && (
                  <span className="text-xs font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-white text-[#801618] border border-black">
                    Complete
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-white/90 mt-0.5">
                {totalCompletedCr} of 90 Credit Hours Completed ({totalCompletedCount} Subjects Entered)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isConcrete ? (
              <div className="px-5 py-2 rounded-xl bg-white text-[#801618] border-2 border-black font-mono font-black text-2xl sm:text-3xl shadow-[3px_3px_0px_0px_#000] tracking-tight">
                {cgpa}
              </div>
            ) : (
              <div className="px-4 py-2 rounded-xl bg-white text-black border-2 border-black shadow-[3px_3px_0px_0px_#000]">
                <TentativeCGPA cgpa={cgpa} partialSem={partialSem} missingCount={missingCount} size="sm" />
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};
