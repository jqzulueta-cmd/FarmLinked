import { Head, Link } from '@inertiajs/react';
import { Avatar, Badge, Card, Page, Stat, btnPrimary, date, peso } from '@/components/admin-ui';

type S = Record<string, number>;

const Bar = ({ label, value, text }: { label: string; value: number; text: string }) => (
  <div>
    <div className="mb-1 flex justify-between gap-2 text-xs text-[#727E6E]"><span>{label}</span><span>{text}</span></div>
    <div className="h-2 rounded-full bg-black/10">
      <div className="h-2 rounded-full bg-[#004839]" style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  </div>
);

export default function Dashboard({ stats, recentUsers, recentLogins }: {
  stats: S; recentUsers: any[]; recentLogins: any[];
}) {
  const total = stats.buyers + stats.farmers || 1;
  const decided = stats.farmers + stats.rejected || 1;

  return (
    <>
      <Head title="Dashboard" />
      <Page title="Dashboard" subtitle="Overall progress of FarmLinked at a glance.">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat label="Total users" value={stats.users} />
          <Stat label="Buyers" value={stats.buyers} />
          <Stat label="Approved farmers" value={stats.farmers} />
          <Stat label="Pending approvals" value={stats.pending} accent={stats.pending > 0} hint="Needs your review" />
          <Stat label="Logins today" value={stats.logins} hint={`${stats.failed} failed`} />
          <Stat label="Revenue (paid)" value={peso(stats.revenue)} />
          <Stat label="Unpaid billings" value={peso(stats.unpaid)} />
          <Stat label="Avg. rating" value={`${stats.rating} ★`} hint={`${stats.reviews} reviews`} />
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card className="space-y-5 p-5">
            <h2 className="font-semibold text-[#111]">Progress</h2>
            <Bar label="Farmers vs all users" value={(stats.farmers / total) * 100} text={`${stats.farmers} of ${total}`} />
            <Bar label="Seller applications approved" value={(stats.farmers / decided) * 100} text={`${stats.farmers} of ${decided}`} />
            <Link href="/admin/approvals" className={`${btnPrimary} w-full`}>
              Review {stats.pending} pending
            </Link>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-[#111]">Newest users</h2>
              <Link href="/admin/users" className="text-xs font-medium text-[#004839] hover:underline">View all</Link>
            </div>
            <ul className="space-y-3">
              {recentUsers.length === 0 && <li className="text-sm text-[#727E6E]">No users yet.</li>}
              {recentUsers.map((u) => (
                <li key={u.id} className="flex items-center gap-3">
                  <Avatar name={u.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#111]">{u.name}</p>
                    <p className="text-xs text-[#727E6E]">{date(u.created_at)}</p>
                  </div>
                  <Badge tone={u.seller_status === 'approved' ? 'green' : u.seller_status === 'pending' ? 'amber' : 'blue'}>
                    {u.seller_status === 'approved' ? 'farmer' : u.seller_status === 'pending' ? 'pending' : 'buyer'}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5 md:col-span-2 lg:col-span-1">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-[#111]">Recent logins</h2>
              <Link href="/admin/login-activity" className="text-xs font-medium text-[#004839] hover:underline">View all</Link>
            </div>
            <ul className="space-y-3">
              {recentLogins.length === 0 && <li className="text-sm text-[#727E6E]">No activity yet.</li>}
              {recentLogins.map((l, i) => (
                <li key={i} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate text-[#111]">{l.name ?? 'Unknown'}</span>
                  <Badge tone={l.status === 'failed' ? 'red' : 'green'}>{l.status}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </Page>
    </>
  );
}
