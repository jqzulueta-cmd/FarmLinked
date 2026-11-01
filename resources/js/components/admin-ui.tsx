import { ReactNode } from 'react';
import AppLayout from '@/layouts/app-layout'; // <- your layout that holds the green FarmLinked sidebar

/** Shared look for every admin page. Change colors/spacing here and all pages follow. */

export const btnPrimary =
  'inline-flex items-center justify-center rounded-full bg-[#004839] px-5 py-2 text-sm font-semibold text-[#E5FB6E] transition hover:bg-[#003a2e]';
export const btnGhost =
  'inline-flex items-center justify-center rounded-full border border-black/15 px-5 py-2 text-sm font-medium text-[#111] transition hover:bg-black/5';

export const Page = ({ title, subtitle, action, children }: {
  title: string; subtitle?: string; action?: ReactNode; children: ReactNode;
}) => (
  <AppLayout>
    <div className="min-h-full w-full bg-white">
      <div className="mx-auto w-full max-w-7xl space-y-5 p-4 sm:space-y-6 sm:p-6 lg:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-[#111] sm:text-3xl">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-[#727E6E]">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
        {children}
      </div>
    </div>
  </AppLayout>
);

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-2xl border border-black/10 bg-white shadow-sm ${className}`}>{children}</div>
);

export const Stat = ({ label, value, hint, accent = false }: {
  label: string; value: ReactNode; hint?: string; accent?: boolean;
}) => (
  <div className={`min-w-0 rounded-2xl border p-4 shadow-sm sm:p-5 ${
    accent ? 'border-[#004839] bg-[#004839]' : 'border-black/10 bg-white'}`}>
    <p className={`truncate text-xs sm:text-sm ${accent ? 'text-white/70' : 'text-[#727E6E]'}`}>{label}</p>
    <p className={`mt-1 truncate text-2xl font-bold sm:text-3xl ${accent ? 'text-[#E5FB6E]' : 'text-[#111]'}`}>{value}</p>
    {hint && <p className={`mt-1 truncate text-xs ${accent ? 'text-white/60' : 'text-[#727E6E]'}`}>{hint}</p>}
  </div>
);

const tones: Record<string, string> = {
  green: 'bg-emerald-100 text-emerald-800',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-red-100 text-red-700',
  blue: 'bg-sky-100 text-sky-800',
  gray: 'bg-black/5 text-[#727E6E]',
};
export const Badge = ({ tone = 'gray', children }: { tone?: keyof typeof tones; children: ReactNode }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium capitalize ${tones[tone]}`}>
    {children}
  </span>
);

export const Avatar = ({ name }: { name?: string }) => (
  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#004839] font-bold text-[#E5FB6E]">
    {(name ?? '?')[0]?.toUpperCase()}
  </div>
);

export const Table = ({ head, empty, rows, children }: {
  head: string[]; empty: string; rows: number; children: ReactNode;
}) => (
  <Card className="overflow-x-auto">
    <table className="w-full min-w-[640px] text-left text-sm text-[#111]">
      <thead className="bg-[#F6F6F4] text-xs uppercase tracking-wide text-[#727E6E]">
        <tr>{head.map((h) => <th key={h} className="px-5 py-3 font-medium">{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-black/5">
        {rows === 0 && (
          <tr><td colSpan={head.length} className="px-5 py-16 text-center text-[#727E6E]">{empty}</td></tr>
        )}
        {children}
      </tbody>
    </table>
  </Card>
);

export const date = (d: string) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
export const peso = (n: number) => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2 });
