import AppLayout from '@/layouts/app-layout'; // the layout that holds the green FarmLinked sidebar
import { Reveal } from '@/components/reveal';
import type { LucideIcon } from 'lucide-react';
import { ReactNode, useLayoutEffect, useRef } from 'react';

/** Shared look for every admin page (same design as the shop: soft green canvas, white cards, forest + lime). Change it here and all pages follow. */

export const btnPrimary =
  'inline-flex items-center justify-center rounded-full bg-[#0D3B2E] px-5 py-2 text-sm font-bold text-[#D4F34A] transition hover:bg-[#1B4E3E] active:scale-[0.98]';
export const btnGhost =
  'inline-flex items-center justify-center rounded-full border border-[#0D3B2E]/25 px-5 py-2 text-sm font-semibold text-[#0D3B2E] transition hover:bg-[#D4F34A]/20 active:scale-[0.98]';

export const Page = ({ title, subtitle, action, children }: {
  title: string; subtitle?: string; action?: ReactNode; children: ReactNode;
}) => (
  <AppLayout>
    <div className="fl-light min-h-full w-full bg-[#F3FCF4] text-[#151D19]">
      <div className="fl-page mx-auto w-full max-w-[1320px] space-y-5 p-4 sm:space-y-6 sm:p-6 lg:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-[#00241A] sm:text-[32px] sm:leading-10">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-[#5A6B62]">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
        {children}
      </div>
    </div>
  </AppLayout>
);

export const Card = ({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) => (
  <Reveal delay={delay} className={`rounded-2xl border border-[#E2E8DF] bg-white shadow-[0_8px_30px_-4px_rgba(13,59,46,0.06)] ${className}`}>{children}</Reveal>
);

export const Stat = ({ label, value, hint, icon: Icon, accent = false, delay = 0 }: {
  label: string; value: ReactNode; hint?: string; icon?: LucideIcon; accent?: boolean; delay?: number;
}) => (
  <Reveal delay={delay} className={`fl-card min-w-0 rounded-2xl border p-4 shadow-[0_8px_30px_-4px_rgba(13,59,46,0.06)] sm:p-5 ${
    accent ? 'border-[#0D3B2E] bg-[#0D3B2E]' : 'border-[#E2E8DF] bg-white'}`}>
    {Icon && (
      <span className={`mb-3 grid h-10 w-10 place-items-center rounded-xl ${accent ? 'bg-[#D4F34A] text-[#0D3B2E]' : 'bg-[#E7F4E9] text-[#0F5B3A] dark:bg-[#22C55E]/15 dark:text-[#4ADE80]'}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
    )}
    <p className={`truncate text-xs font-semibold sm:text-sm ${accent ? 'text-white/70' : 'text-[#5A6B62]'}`}>{label}</p>
    <p className={`font-label mt-1 truncate text-2xl font-bold tracking-tight sm:text-3xl ${accent ? 'text-[#D4F34A]' : 'text-[#00241A]'}`}>{value}</p>
    {hint && <p className={`mt-1 truncate text-xs ${accent ? 'text-white/60' : 'text-[#5A6B62]'}`}>{hint}</p>}
  </Reveal>
);

const tones: Record<string, string> = {
  green: 'bg-[#D4F34A] text-[#0D3B2E] dark:bg-[#22C55E]/15 dark:text-[#4ADE80] dark:ring-1 dark:ring-[#22C55E]/35',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-red-100 text-red-700',
  blue: 'bg-[#E7F0E9] text-[#0D3B2E]',
  gray: 'bg-[#EDF6EF] text-[#5A6B62]',
};
export const Badge = ({ tone = 'gray', children }: { tone?: keyof typeof tones; children: ReactNode }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold capitalize ${tones[tone]}`}>
    {children}
  </span>
);

export const Avatar = ({ name }: { name?: string }) => (
  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0D3B2E] font-bold text-[#D4F34A]">
    {(name ?? '?')[0]?.toUpperCase()}
  </div>
);

export const Table = ({ head, empty, rows, children }: {
  head: string[]; empty: string; rows: number; children: ReactNode;
}) => {
  const body = useRef<HTMLTableSectionElement>(null);
  // phones show each row as a card, so every cell carries its column name
  useLayoutEffect(() => {
    body.current?.querySelectorAll('tr').forEach((tr) =>
      Array.from(tr.cells).forEach((td, i) => { if (td.colSpan === 1) td.dataset.label = head[i] ?? ''; }));
  });
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-left text-sm text-[#151D19] max-md:block md:min-w-[640px]">
        <thead className="bg-[#EDF6EF] text-xs font-bold tracking-wide text-[#5A6B62] uppercase max-md:hidden">
          <tr>{head.map((h) => <th key={h} className="px-5 py-3">{h}</th>)}</tr>
        </thead>
        <tbody ref={body} className="divide-y divide-[#E2E8DF] max-md:block max-md:[&_td]:block max-md:[&_td]:max-w-full max-md:[&_td]:px-4 max-md:[&_td]:py-1 max-md:[&_td]:break-words max-md:[&_td]:whitespace-normal max-md:[&_td]:before:block max-md:[&_td]:before:text-[11px] max-md:[&_td]:before:font-bold max-md:[&_td]:before:text-[#5A6B62] max-md:[&_td]:before:uppercase max-md:[&_td]:before:content-[attr(data-label)] max-md:[&_tr]:block max-md:[&_tr]:py-3 [&>tr]:transition-colors [&>tr:hover]:bg-[#F3FCF4]">
          {rows === 0 && (
            <tr><td colSpan={head.length} className="px-5 py-16 text-center text-[#5A6B62]">{empty}</td></tr>
          )}
          {children}
        </tbody>
      </table>
    </Card>
  );
};

export const date = (d: string) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
export const peso = (n: number) => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2 });
