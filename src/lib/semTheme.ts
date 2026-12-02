export interface SemTheme {
  bar: string;
  chip: string;
  pill: string;
  head: string;
  dot: string;
}

export const SEM_THEME: Record<number, SemTheme> = {
  1: { bar: 'bg-blue-600', chip: 'bg-blue-100 text-blue-800 border-blue-300', pill: 'bg-blue-50 text-blue-900', head: 'bg-blue-50 border-blue-200', dot: 'bg-blue-500' },
  2: { bar: 'bg-green-600', chip: 'bg-green-100 text-green-800 border-green-300', pill: 'bg-green-50 text-green-900', head: 'bg-green-50 border-green-200', dot: 'bg-green-500' },
  3: { bar: 'bg-purple-600', chip: 'bg-purple-100 text-purple-800 border-purple-300', pill: 'bg-purple-50 text-purple-900', head: 'bg-purple-50 border-purple-200', dot: 'bg-purple-500' },
  4: { bar: 'bg-amber-600', chip: 'bg-amber-100 text-amber-800 border-amber-300', pill: 'bg-amber-50 text-amber-900', head: 'bg-amber-50 border-amber-200', dot: 'bg-amber-500' },
  5: { bar: 'bg-rose-600', chip: 'bg-rose-100 text-rose-800 border-rose-300', pill: 'bg-rose-50 text-rose-900', head: 'bg-rose-50 border-rose-200', dot: 'bg-rose-500' },
};

export const semTheme = (sem: number): SemTheme => SEM_THEME[sem] ?? SEM_THEME[1];
