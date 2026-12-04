import { Head, Link } from '@inertiajs/react';
import { BarChart3, Clock, Download, Users, Wallet } from 'lucide-react';
import { Badge, Card, Page, Stat, btnGhost, peso } from '@/components/admin-ui';
import { cn } from '@/lib/utils';

type S = Record<string, number>;
type Month = { label: string; sales: number; commission: number };
type Item = { who: string; what: string; at: string; status: string; tone: 'amber' | 'red'; href: string };

// plain links: the browser downloads the CSV (an Inertia visit would try to render it)
const exports = [
  { what: 'orders', label: 'Orders' },
  { what: 'payouts', label: 'Payments' },
  { what: 'users', label: 'Users' },
];

const whole = (n: number) => '₱' + Math.round(n).toLocaleString('en-PH');
const short = (n: number) => (n >= 1000 ? '₱' + Math.round(n / 1000) + 'k' : whole(n));

// "+12% vs last month" from the last two chart months; nothing when last month had no sales
function trend(now: number, before: number) {
  if (!now && before) return 'Nothing yet this month';
  if (!before) return undefined;
  const pct = Math.round(((now - before) / before) * 100);
  return `${pct >= 0 ? '+' : ''}${pct}% vs last month`;
}

export default function Dashboard({ stats, months, attention }: { stats: S; months: Month[]; attention: Item[] }) {
  const top = Math.max(...months.map((m) => m.sales), 1);
  const [prev, cur] = [months[months.length - 2], months[months.length - 1]];

  return (
    <>
      <Head title="Dashboard" />
      <Page title="Dashboard" subtitle="Overall progress of FarmLinked at a glance." action={
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
          {exports.map((e) => (
            <a key={e.what} href={`/admin/export/${e.what}`} className={cn(btnGhost, 'gap-1 whitespace-nowrap px-2 text-xs sm:gap-1.5 sm:px-5 sm:text-sm')} download>
              <Download className="h-4 w-4" aria-hidden="true" /> {e.label} CSV
            </a>
          ))}
        </div>
      }>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat delay={0} label="Sales volume" icon={BarChart3} value={peso(stats.unpaid)} hint={trend(cur?.sales ?? 0, prev?.sales ?? 0) ?? 'All time'} />
          <Stat delay={60} label="Commission earned (5%)" icon={Wallet} value={peso(stats.revenue)} hint={trend(cur?.commission ?? 0, prev?.commission ?? 0) ?? 'All time'} />
          <Link href="/admin/seller-applications" className="contents">
            <Stat delay={120} label="Pending approvals" icon={Clock} value={stats.pending} accent={stats.pending > 0} hint={stats.pending > 0 ? 'Review now' : 'All reviewed'} />
          </Link>
          <Stat delay={180} label="Users" icon={Users} value={stats.users.toLocaleString()} hint={`+${stats.new_users} this month`} />
        </div>

        <dl className="flex flex-wrap gap-x-6 gap-y-1 px-1 text-sm text-[#5A6B62]">
          {[
            ['Buyers', stats.buyers.toLocaleString()],
            ['Farmers', stats.farmers.toLocaleString()],
            ['Logins today', stats.logins.toLocaleString()],
            ['Failed logins', stats.failed.toLocaleString()],
            ['Rating', stats.reviews ? `${stats.rating} ★ (${stats.reviews})` : 'No reviews'],
          ].map(([k, v]) => (
            <div key={k} className="flex gap-1.5">
              <dt>{k}</dt>
              <dd className={`font-semibold ${k === 'Failed logins' && stats.failed > 0 ? 'text-red-700 dark:text-red-300' : 'text-[#151D19]'}`}>{v}</dd>
            </div>
          ))}
        </dl>

        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold text-[#151D19]">Sales and commission, last 6 months</h2>
            <p className="flex items-center gap-3 text-xs text-[#5A6B62]">
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#22C55E]/40" />Sales</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#15803D]" />Commission</span>
            </p>
          </div>
          <div className="flex gap-3">
            <div className="flex h-44 flex-col justify-between pb-5 text-right text-[10px] text-[#5A6B62]">
              <span>{short(top)}</span><span>{short(top / 2)}</span><span>₱0</span>
            </div>
            <div className="flex h-44 flex-1 items-end gap-2 sm:gap-4" role="img" aria-label={months.map((m) => `${m.label}: sales ${whole(m.sales)}, commission ${whole(m.commission)}`).join('; ')}>
              {months.map((m) => (
                <div key={m.label} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span className="pointer-events-none absolute -top-2 z-10 whitespace-nowrap rounded-md bg-[#0D3B2E] px-2 py-1 text-[10px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                    {whole(m.sales)} · fee {whole(m.commission)}
                  </span>
                  <div className="flex w-full max-w-16 flex-col justify-end overflow-hidden rounded-t-lg" style={{ height: `${Math.max((m.sales / top) * 100, m.sales > 0 ? 4 : 1)}%` }}>
                    <div className="flex-1 bg-[#22C55E]/40" />
                    <div className="bg-[#15803D]" style={{ height: `${m.sales > 0 ? Math.max((m.commission / m.sales) * 100, m.commission > 0 ? 6 : 0) : 0}%` }} />
                  </div>
                  <span className="text-xs text-[#151D19]">{m.label}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 font-semibold text-[#151D19]">Needs attention</h2>
          {attention.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#5A6B62]">Nothing waiting. Applications, disputes and reports show up here.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-sm">
                <thead>
                  <tr className="text-left text-xs text-[#5A6B62]">
                    <th className="pb-2 font-medium">Who</th><th className="pb-2 font-medium">What</th><th className="pb-2 font-medium">When</th><th className="pb-2 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attention.map((a, i) => (
                    <tr key={i} className="border-t border-[#E2E8DF] dark:border-white/10">
                      <td className="py-2.5 pr-3 font-medium text-[#151D19]"><Link href={a.href} className="hover:underline">{a.who}</Link></td>
                      <td className="py-2.5 pr-3 text-[#151D19]">{a.what}</td>
                      <td className="py-2.5 pr-3 text-[#5A6B62]">{a.at}</td>
                      <td className="py-2.5 text-right"><Badge tone={a.tone}>{a.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </Page>
    </>
  );
}
