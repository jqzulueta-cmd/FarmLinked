import { Head, Link } from '@inertiajs/react';
import { BarChart3, Clock, Download, LogIn, ShoppingCart, Sprout, Star, Users, Wallet } from 'lucide-react';
import { Avatar, Badge, Card, Page, Stat, btnGhost, btnPrimary, date, peso } from '@/components/admin-ui';

type S = Record<string, number>;

const Bar = ({ label, value, text }: { label: string; value: number; text: string }) => (
  <div>
    <div className="mb-1 flex justify-between gap-2 text-xs text-[#5A6B62]"><span>{label}</span><span>{text}</span></div>
    <div className="h-2.5 rounded-full bg-black/10 dark:bg-white/10">
      <div className="h-2.5 rounded-full bg-[#22C55E] transition-[width] duration-700" style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  </div>
);

type Month = { label: string; sales: number; commission: number };

// plain links: the browser downloads the CSV (an Inertia visit would try to render it)
const exports = [
  { what: 'orders', label: 'Orders' },
  { what: 'payouts', label: 'Payments' },
  { what: 'users', label: 'Users' },
];

export default function Dashboard({ stats, months, recentUsers, recentLogins }: {
  stats: S; months: Month[]; recentUsers: any[]; recentLogins: any[];
}) {
  const top = Math.max(...months.map((m) => m.sales), 1);
  const total = stats.users || 1;
  const decided = stats.farmers + stats.rejected || 1;

  return (
    <>
      <Head title="Dashboard" />
      <Page title="Dashboard" subtitle="Overall progress of FarmLinked at a glance." action={
        <div className="flex flex-wrap gap-2">
          {exports.map((e) => (
            <a key={e.what} href={`/admin/export/${e.what}`} className={`${btnGhost} gap-1.5`} download>
              <Download className="h-4 w-4" aria-hidden="true" /> {e.label} CSV
            </a>
          ))}
        </div>
      }>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat delay={0} label="Total users" icon={Users} value={stats.users} />
          <Stat delay={60} label="Buyers" icon={ShoppingCart} value={stats.buyers} />
          <Stat delay={120} label="Approved farmers" icon={Sprout} value={stats.farmers} />
          <Stat delay={180} label="Pending approvals" icon={Clock} value={stats.pending} accent={stats.pending > 0} hint="Needs your review" />
          <Stat delay={240} label="Logins today" icon={LogIn} value={stats.logins} hint={`${stats.failed} failed`} />
          <Stat delay={300} label="Profit earned (5%)" icon={Wallet} value={peso(stats.revenue)} />
          <Stat delay={360} label="Sales volume" icon={BarChart3} value={peso(stats.unpaid)} />
          <Stat delay={420} label="Avg. rating" icon={Star} value={`${stats.rating} ★`} hint={`${stats.reviews} reviews`} />
        </div>

        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold text-[#151D19]">Sales, last 6 months</h2>
            <p className="text-xs text-[#5A6B62]">Bar = sales · green figure = FarmLinked commission</p>
          </div>
          <div className="flex h-44 items-end gap-2 sm:gap-4" role="img" aria-label={months.map((m) => `${m.label}: sales ${peso(m.sales)}, commission ${peso(m.commission)}`).join('; ')}>
            {months.map((m) => (
              <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] font-semibold text-[#16A34A] dark:text-[#4ADE80]">{m.commission > 0 ? peso(m.commission).replace('.00', '') : ''}</span>
                <span className="text-[10px] text-[#5A6B62]">{m.sales > 0 ? peso(m.sales).replace('.00', '') : ''}</span>
                <div className="w-full max-w-16 rounded-t-lg bg-[#22C55E]" style={{ height: `${Math.max((m.sales / top) * 100, m.sales > 0 ? 4 : 1)}%`, opacity: m.sales > 0 ? 1 : 0.25 }} />
                <span className="text-xs text-[#151D19]">{m.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card className="space-y-5 p-5">
            <h2 className="font-semibold text-[#151D19]">Progress</h2>
            <Bar label="Farmers vs all users" value={(stats.farmers / total) * 100} text={`${stats.farmers} of ${total}`} />
            <Bar label="Seller applications approved" value={(stats.farmers / decided) * 100} text={`${stats.farmers} of ${decided}`} />
            <Link href="/admin/seller-applications" className={`${btnPrimary} w-full`}>
              Review {stats.pending} pending
            </Link>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-[#151D19]">Newest users</h2>
              <Link href="/admin/users" className="text-xs font-semibold text-[#0D3B2E] hover:underline dark:text-[#4ADE80]">View all</Link>
            </div>
            <ul className="space-y-3">
              {recentUsers.length === 0 && <li className="text-sm text-[#5A6B62]">No users yet.</li>}
              {recentUsers.map((u) => (
                <li key={u.id} className="flex items-center gap-3">
                  <Avatar name={u.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#151D19]">{u.name}</p>
                    <p className="text-xs text-[#5A6B62]">{date(u.created_at)}</p>
                  </div>
                  <Badge tone={u.seller_status === 'approved' ? 'green' : u.seller_status === 'pending' ? 'amber' : 'blue'}>
                    {u.role === 'courier' ? 'courier' : u.seller_status === 'approved' ? 'farmer' : u.seller_status === 'pending' ? 'pending' : 'buyer'}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5 md:col-span-2 lg:col-span-1">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-[#151D19]">Recent logins</h2>
              <Link href="/admin/login-activity" className="text-xs font-semibold text-[#0D3B2E] hover:underline dark:text-[#4ADE80]">View all</Link>
            </div>
            <ul className="space-y-3">
              {recentLogins.length === 0 && <li className="text-sm text-[#5A6B62]">No activity yet.</li>}
              {recentLogins.map((l, i) => (
                <li key={i} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate text-[#151D19]">{l.status === 'deleted' ? l.note : (l.name ?? 'Unknown')}</span>
                  <Badge tone={l.status === 'failed' ? 'red' : l.status === 'deleted' ? 'amber' : 'green'}>{l.status}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </Page>
    </>
  );
}
