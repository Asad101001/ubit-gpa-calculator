import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from 'recharts';
import { TrendingUp, TrendingDown, Minus, Target, Award, AlertTriangle, Layers } from 'lucide-react';
import {
  cumulativeStats,
  categoryStats,
  latestDelta,
  projectPartial,
  requiredForTarget,
  formatGpa,
  type MarksRecord,
} from '../lib/gpa';

const TARGETS = [3.0, 3.5, 3.7];

const DeltaTag = ({ value, digits = 2 }: { value: number | null; digits?: number }) => {
  if (value === null) return null;
  if (value === 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-gray-500">
        <Minus size={10} /> 0.{'0'.repeat(digits)}
      </span>
    );
  }
  const up = value > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[11px] font-black ${up ? 'text-green-600' : 'text-red-600'}`}>
      <Icon size={11} /> {up ? '+' : ''}{value.toFixed(digits)}
    </span>
  );
};

const StatCard = ({
  label,
  value,
  sub,
  highlight = false,
  icon: Icon,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  highlight?: boolean;
  icon: React.ElementType;
}) => (
  <div
    className={`p-3 sm:p-4 rounded-sm border-2 border-black shadow-[3px_3px_0px_0px_#000] ${
      highlight ? 'bg-[#801618] text-white' : 'bg-surface text-textMain'
    }`}
  >
    <div className="flex items-center gap-1.5 mb-2">
      <Icon size={13} strokeWidth={2.5} className={highlight ? 'text-white' : 'text-[#801618]'} />
      <span className={`text-[11px] font-black uppercase tracking-wider ${highlight ? 'text-white/90' : 'text-textMuted'}`}>
        {label}
      </span>
    </div>
    <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight leading-none">{value}</div>
    {sub && <div className={`mt-1.5 text-[11px] font-bold ${highlight ? 'text-white/80' : 'text-textMuted'}`}>{sub}</div>}
  </div>
);

export const ProfileInsights = ({ marks }: { marks: MarksRecord | null }) => {
  const [target, setTarget] = useState(3.5);

  const cum = useMemo(() => cumulativeStats(marks), [marks]);
  const delta = useMemo(() => latestDelta(cum.trend), [cum.trend]);
  const categories = useMemo(() => categoryStats(marks), [marks]);
  const projection = useMemo(() => projectPartial(marks), [marks]);
  const need = useMemo(() => requiredForTarget(marks, target), [marks, target]);

  if (!marks || cum.latestStartedSem === 0) return null;

  const last = cum.trend[cum.trend.length - 1];
  const chartData = cum.trend.map(t => ({
    name: `Sem ${t.sem}`,
    SGPA: t.sgpa,
    CGPA: t.cgpa,
  }));

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          highlight
          icon={Award}
          label={cum.isFinal ? 'CGPA' : 'CGPA*'}
          value={formatGpa(cum.cgpa, 3)}
          sub={
            <span className="flex items-center gap-1.5">
              <DeltaTag value={delta.cgpa} digits={3} />
              {!cum.isFinal && <span>tentative</span>}
            </span>
          }
        />
        <StatCard
          icon={TrendingUp}
          label={last ? `Sem ${last.sem} SGPA${last.complete ? '' : '*'}` : 'SGPA'}
          value={formatGpa(last?.sgpa ?? null)}
          sub={<DeltaTag value={delta.sgpa} />}
        />
        <StatCard
          icon={Layers}
          label="Credits Earned"
          value={
            <>
              {cum.earnedCredits}
              <span className="text-sm text-textMuted font-bold"> / {cum.attemptedCredits}</span>
            </>
          }
          sub="earned / attempted"
        />
        <StatCard
          icon={AlertTriangle}
          label="Failed Courses"
          value={<span className={cum.failed > 0 ? 'text-red-600' : 'text-green-600'}>{cum.failed}</span>}
          sub={cum.failed > 0 ? 'below 50 marks' : 'clean record'}
        />
      </div>

      {chartData.length > 0 && (
        <div className="bg-surface border-2 border-black rounded-sm p-4 shadow-[3px_3px_0px_0px_#801618]">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-textMain">Semester Trend</h4>
            <div className="flex items-center gap-3 text-[11px] font-black uppercase">
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#801618]" />SGPA</span>
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-gray-800" />CGPA</span>
            </div>
          </div>
          <div className="h-48 sm:h-56">
            <ResponsiveContainer width="100%" height={200} minWidth={0}>
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" />
                <XAxis dataKey="name" padding={{ left: 16, right: 16 }} tick={{ fontSize: 11, fontWeight: 700 }} />
                <YAxis domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} tick={{ fontSize: 11, fontWeight: 700 }} />
                <ReferenceLine y={3} stroke="rgba(0,0,0,0.25)" strokeDasharray="4 4" />
                <Tooltip
                  contentStyle={{ border: '2px solid #000', borderRadius: 2, fontSize: 12, fontWeight: 700 }}
                  formatter={(v) => (typeof v === 'number' ? v.toFixed(3) : v)}
                />
                <Line type="monotone" dataKey="SGPA" stroke="#801618" strokeWidth={3} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} />
                <Line type="monotone" dataKey="CGPA" stroke="#1f2937" strokeWidth={2.5} strokeDasharray="5 3" dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {projection && (
        <div className="bg-amber-50 border-2 border-black rounded-sm p-4 shadow-[3px_3px_0px_0px_#000]">
          <div className="flex items-center gap-2 mb-3">
            <Target size={14} className="text-[#801618]" />
            <h4 className="text-xs font-black uppercase tracking-wider text-textMain">
              Semester {projection.sem} Outlook · {projection.pendingCourses.length} result{projection.pendingCourses.length !== 1 ? 's' : ''} pending
            </h4>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="p-3 bg-white border-2 border-black rounded-sm">
              <div className="text-[11px] font-black uppercase text-textMuted">Final CGPA range</div>
              <div className="font-mono font-black text-lg">
                {projection.floorCgpa.toFixed(3)} – {projection.ceilingCgpa.toFixed(3)}
              </div>
              <div className="text-[11px] font-bold text-textMuted">now {projection.currentCgpa.toFixed(3)}</div>
            </div>
            <div className="p-3 bg-white border-2 border-black rounded-sm">
              <div className="text-[11px] font-black uppercase text-textMuted">Final SGPA range</div>
              <div className="font-mono font-black text-lg">
                {projection.floorSgpa.toFixed(2)} – {projection.ceilingSgpa.toFixed(2)}
              </div>
              <div className="text-[11px] font-bold text-textMuted">now {formatGpa(projection.currentSgpa)}</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black uppercase text-textMuted">Target CGPA</span>
            {TARGETS.map(t => (
              <button
                key={t}
                onClick={() => setTarget(t)}
                className={`px-2.5 py-1 text-xs font-black rounded-sm border-2 border-black ${
                  target === t ? 'bg-[#801618] text-white' : 'bg-white text-textMain'
                }`}
              >
                {t.toFixed(1)}
              </button>
            ))}
            <span className="text-xs font-bold text-textMain">
              {need?.status === 'secured' && 'Already secured with passing grades in the remaining courses.'}
              {need?.status === 'impossible' && `Out of reach — best possible is ${need.maxCgpa.toFixed(3)}.`}
              {need?.status === 'needed' && `Need an average grade point of ${need.avgGp.toFixed(2)} across the pending courses.`}
            </span>
          </div>
          <div className="mt-2 text-[11px] font-bold text-textMuted">
            Range assumes pending courses land between a bare pass (50) and a full 4.0.
          </div>
        </div>
      )}

      {categories.length > 1 && (
        <div className="bg-surface border-2 border-black rounded-sm p-4 shadow-[3px_3px_0px_0px_#000]">
          <h4 className="text-xs font-black uppercase tracking-wider text-textMain mb-3">Strength by Category</h4>
          <div className="space-y-2.5">
            {categories.map(c => (
              <div key={c.type}>
                <div className="flex items-center justify-between text-[11px] font-black mb-1">
                  <span className="uppercase tracking-wide">{c.type} <span className="text-textMuted">· {c.courses} courses</span></span>
                  <span className="font-mono">{c.avgGp.toFixed(2)}</span>
                </div>
                <div className="h-2.5 bg-black/10 border border-black rounded-sm overflow-hidden">
                  <div className="h-full bg-[#801618]" style={{ width: `${(c.avgGp / 4) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};
