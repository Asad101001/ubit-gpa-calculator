import { motion } from 'framer-motion';
import { ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, ReferenceLine, Cell } from 'recharts';
import { TrendingUp, TrendingDown, BookOpen, Download } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';
import { SEM1_COURSES, SEM2_COURSES, SEM3_COURSES, SEM4_COURSES, SEM5_COURSES } from '../lib/utils';

const CREDITS_BY_CODE: Record<string, number> = Object.fromEntries(
  [...SEM1_COURSES, ...SEM2_COURSES, ...SEM3_COURSES, ...SEM4_COURSES, ...SEM5_COURSES].map(c => [c.code, c.credits])
);

const SEM_CHART_COLORS: Record<string, { fill: string; label: string }> = {
  'Sem 1': { fill: '#801618', label: 'Semester 1' },
  'Sem 2': { fill: '#d97706', label: 'Semester 2' },
  'Sem 3': { fill: '#7c3aed', label: 'Semester 3' },
  'Sem 4': { fill: '#10b981', label: 'Semester 4' },
  'Sem 5': { fill: '#2563eb', label: 'Semester 5' },
};

export const MetricCard = ({ title, value, subtitle, icon: Icon, highlight = false }: any) => (
  <motion.div 
    initial={{ opacity: 0, y: 15 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    whileHover={{ y: -3 }}
    transition={{ type: "spring", stiffness: 300, damping: 20 }}
    className={`p-4 sm:p-6 rounded-2xl border-2 transition-all relative overflow-hidden group ${
    highlight 
      ? 'bg-[#801618] text-white border-black shadow-[4px_4px_0px_0px_#000]' 
      : 'glass border-black shadow-[3px_3px_0px_0px_#000] hover:translate-x-0.5 hover:translate-y-0.5'
  }`}>
    <div className="relative z-10 flex flex-col h-full justify-between">
      <div className="flex items-center gap-2.5 mb-3 sm:mb-4">
        <div className={`p-2 sm:p-2.5 rounded-xl border-2 border-black ${highlight ? 'bg-white text-[#801618] shadow-[1.5px_1.5px_0px_0px_#000]' : 'bg-[#801618] text-white shadow-[1.5px_1.5px_0px_0px_#000]'}`}>
          <Icon size={18} strokeWidth={2.5} />
        </div>
        <h3 className={`text-[10px] sm:text-xs font-black uppercase tracking-wider ${highlight ? 'text-white' : 'text-gray-700'}`}>{title}</h3>
      </div>
      <div className="flex items-baseline gap-2">
        <span className={`text-3xl sm:text-5xl font-black font-mono tracking-tight ${highlight ? 'text-white' : 'text-textMain'}`}>
          {typeof value === 'number' || (!isNaN(parseFloat(value)) && isFinite(Number(value))) ? (
            <AnimatedCounter value={value} decimals={2} />
          ) : (
            value
          )}
        </span>
        {subtitle && <span className={`text-xs sm:text-sm font-mono font-bold truncate max-w-[120px] sm:max-w-none ${highlight ? 'text-white/80' : 'text-textMuted'}`}>{subtitle}</span>}
      </div>
    </div>
  </motion.div>
);

export const Analytics = ({
  bestCourse, worstCourse, chartData,
  sem1Grades, sem2Grades, sem3Grades, sem4Grades, sem5Grades,
}: any) => {

  const filledEntries = (chartData || []).filter((d: any) => d.isFilled);
  const totalCreditsTaken = filledEntries.reduce((a: number, d: any) => a + (CREDITS_BY_CODE[d.name] ?? 0), 0);
  const semestersTouched = new Set(filledEntries.map((d: any) => d.semester)).size;

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass p-3 rounded-xl border-2 border-black text-sm shadow-[3px_3px_0px_0px_#000]">
          <p className="font-black text-textMain mb-0.5">{payload[0].payload.fullname || payload[0].payload.name}</p>
          {payload[0].payload.semester && <p className="text-textMuted text-xs font-bold mb-1.5">{payload[0].payload.semester}</p>}
          <p className="text-black font-mono font-black text-base">GPA: {Number(payload[0].value).toFixed(2)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <>
      <section className="space-y-4 sm:space-y-8 pt-4 sm:pt-8">
        <motion.div 
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8"
        >
          <div>
            <p className="text-[10px] font-bold text-[#801618] uppercase tracking-widest mb-1">Performance Breakdown</p>
            <h2 className="text-2xl sm:text-3xl font-black text-textMain tracking-tight">Advanced Analytics</h2>
          </div>

          {(() => {
            const allGradeGroups = [sem1Grades, sem2Grades, sem3Grades, sem4Grades, sem5Grades].filter(Boolean);
            const hasAnyMark = allGradeGroups.some((g: Record<string, unknown>) =>
              Object.values(g).some(m => m !== '' && m !== null && m !== undefined)
            );
            return (
              <button
                onClick={async () => {
                  if (!hasAnyMark) return;
                  const studentObj: Record<string, any> = {
                    'Name': localStorage.getItem('submitName') || 'Guest Student',
                    'Seat No': 'Calculator Preview',
                  };
                  const mapCodeToId = (code: string) => code.toLowerCase().replace('-', '');
                  allGradeGroups.forEach((g: Record<string, unknown>) => {
                    Object.entries(g).forEach(([code, mark]) => {
                      if (mark !== '' && mark !== null && mark !== undefined) {
                        studentObj[mapCodeToId(code)] = mark;
                      }
                    });
                  });
                  const { generateTranscriptPDF } = await import('../lib/transcriptGenerator');
                  generateTranscriptPDF(studentObj);
                }}
                disabled={!hasAnyMark}
                className={`flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 font-black text-xs rounded-xl border border-black/20 sm:border-2 sm:border-black transition-all shadow-sm sm:shadow-[2px_2px_0px_0px_#000] active:scale-95 w-full sm:w-auto ${
                  !hasAnyMark
                    ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed opacity-60 shadow-none'
                    : 'bg-white hover:bg-[#801618] hover:text-white text-black'
                }`}
              >
                <Download size={15} strokeWidth={2.5} />
                <span>Download PDF Transcript</span>
              </button>
            );
          })()}
        </motion.div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-6 mb-4 sm:mb-6">

          <MetricCard title="Best Performing Course" value={bestCourse.gp.toFixed(1)} subtitle={bestCourse.name} icon={TrendingUp} />
          <MetricCard title="Needs Improvement" value={worstCourse.gp.toFixed(1)} subtitle={worstCourse.name} icon={TrendingDown} />
          <MetricCard title="Total Credits Taken" value={String(totalCreditsTaken)} subtitle={`Across ${semestersTouched} Semester${semestersTouched === 1 ? '' : 's'}`} icon={BookOpen} />
        </div>

        {/* Full-width Course by Course Bar Chart */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          viewport={{ once: true }}
          className="glass rounded-2xl sm:rounded-3xl p-5 sm:p-8 border-2 border-black shadow-[4px_4px_0px_0px_#000] w-full flex flex-col"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-base sm:text-lg font-black text-textMain tracking-tight">Course by Course GPA Comparison</h3>
              <p className="text-xs text-textMuted font-bold mt-0.5">Visual representation of grade points earned per subject</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
              {Object.entries(SEM_CHART_COLORS).map(([key, v]) => (
                <span key={key} className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm border border-black" style={{ backgroundColor: v.fill }} /> {v.label}
                </span>
              ))}
            </div>
          </div>

          <div className="w-full h-80 sm:h-96 min-h-[300px]">
            {chartData && chartData.some((d: any) => d.gpa > 0 || d.isFilled) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 15, right: 15, left: -20, bottom: 25 }}>
                  <XAxis dataKey="name" stroke="#000000" tick={{ fill: '#000000', fontSize: 11, fontWeight: 700 }} angle={-25} textAnchor="end" height={45} />
                  <YAxis domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} stroke="#000000" tick={{ fill: '#000000', fontSize: 11, fontWeight: 700 }} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                  <ReferenceLine y={3.0} stroke="#000000" strokeDasharray="3 3" />
                  <Bar dataKey="gpa" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry: any, index: number) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={SEM_CHART_COLORS[entry.semester]?.fill ?? '#10b981'} 
                        stroke="#000000" 
                        strokeWidth={1.5} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-black/20 rounded-2xl bg-rose-50/50">
                <div className="w-12 h-12 rounded-full bg-[#801618] border-2 border-black flex items-center justify-center mb-3 shadow-[2px_2px_0px_0px_#000]">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
                <h4 className="font-black text-black text-base">Enter Course Marks Above</h4>
                <p className="text-xs text-gray-600 font-medium max-w-sm mt-1">
                  Type in your marks in the calculator or load your seat number from the Results tab to generate your course-by-course GPA comparison.
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </section>
    </>
  );

};

