import { Head, Link, useForm } from '@inertiajs/react';
import { directionsUrl } from '@/lib/directions';
import { Avatar, Badge, Card, Page, Stat, btnPrimary, date, peso } from '@/components/admin-ui';

type S = Record<string, number>;

const Bar = ({ label, value, text }: { label: string; value: number; text: string }) => (
  <div>
    <div className="mb-1 flex justify-between gap-2 text-xs text-[#5A6B62]"><span>{label}</span><span>{text}</span></div>
    <div className="h-2 rounded-full bg-black/10">
      <div className="h-2 rounded-full bg-[#0D3B2E]" style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  </div>
);

type Pickup = { id: number; order: string; buyer: string | null; seller: string | null; status: string; address: string | null; note: string | null };

export default function Dashboard({ stats, recentUsers, recentLogins, pickups, delivery }: {
  stats: S; recentUsers: any[]; recentLogins: any[]; pickups: Pickup[]; delivery: { min_kg: number; max_km: number };
}) {
  const rules = useForm(delivery);
  const total = stats.buyers + stats.farmers || 1;
  const decided = stats.farmers + stats.rejected || 1;

  return (
    <>
      <Head title="Dashboard" />
      <Page title="Dashboard" subtitle="Overall progress of FarmLinked at a glance.">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat delay={0} label="Total users" value={stats.users} />
          <Stat delay={60} label="Buyers" value={stats.buyers} />
          <Stat delay={120} label="Approved farmers" value={stats.farmers} />
          <Stat delay={180} label="Pending approvals" value={stats.pending} accent={stats.pending > 0} hint="Needs your review" />
          <Stat delay={240} label="Logins today" value={stats.logins} hint={`${stats.failed} failed`} />
          <Stat delay={300} label="Profit earned (5%)" value={peso(stats.revenue)} />
          <Stat delay={360} label="Sales volume" value={peso(stats.unpaid)} />
          <Stat delay={420} label="Avg. rating" value={`${stats.rating} ★`} hint={`${stats.reviews} reviews`} />
        </div>

        <Card className="p-5">
          <h2 className="font-semibold text-[#151D19]">Delivery rules</h2>
          <p className="mb-3 text-xs text-[#5A6B62]">Buyers get delivery only if the cart meets the minimum and every farm is within the distance. Otherwise they can only pick up.</p>
          <form onSubmit={(e) => { e.preventDefault(); rules.post('/admin/delivery-rules', { preserveScroll: true }); }} className="flex flex-wrap items-end gap-3 text-sm">
            <label className="flex flex-col gap-1">Minimum order (kg)
              <input type="number" min={0} step="0.5" required value={rules.data.min_kg} onChange={(e) => rules.setData('min_kg', Number(e.target.value))} className="h-10 w-36 rounded-lg border px-3" />
            </label>
            <label className="flex flex-col gap-1">Maximum distance (km)
              <input type="number" min={1} step="1" required value={rules.data.max_km} onChange={(e) => rules.setData('max_km', Number(e.target.value))} className="h-10 w-36 rounded-lg border px-3" />
            </label>
            <button type="submit" disabled={rules.processing} className={btnPrimary}>Save rules</button>
            {rules.recentlySuccessful && <span className="text-green-700">Saved.</span>}
            {(rules.errors.min_kg ?? rules.errors.max_km) && <span className="text-red-600">{rules.errors.min_kg ?? rules.errors.max_km}</span>}
          </form>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-[#151D19]">Pickup orders</h2>
            <Link href="/admin/payments" className="text-xs font-medium text-[#0D3B2E] hover:underline">View payments</Link>
          </div>
          <ul className="divide-y divide-black/5">
            {pickups.length === 0 && <li className="py-2 text-sm text-[#5A6B62]">No pickup orders yet.</li>}
            {pickups.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#151D19]">{p.order} · {p.buyer ?? 'Buyer'} → {p.seller ?? 'Farmer'}</p>
                  <p className="text-xs text-[#5A6B62]">
                    {p.address ? `Meet-up: ${p.address}` : 'Seller has not set a meet-up point'}{p.note ? ` (${p.note})` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={p.status === 'shipped' ? 'green' : p.status === 'confirmed' ? 'blue' : 'amber'}>
                    {p.status === 'shipped' ? 'ready' : p.status}
                  </Badge>
                  {p.address && (
                    <a href={directionsUrl(p.address)} target="_blank" rel="noopener noreferrer" className="rounded-full border border-black/15 px-3 py-1 text-xs font-medium text-[#151D19] hover:bg-black/5">
                      Get directions
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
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
              <Link href="/admin/users" className="text-xs font-medium text-[#0D3B2E] hover:underline">View all</Link>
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
                    {u.seller_status === 'approved' ? 'farmer' : u.seller_status === 'pending' ? 'pending' : 'buyer'}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5 md:col-span-2 lg:col-span-1">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-[#151D19]">Recent logins</h2>
              <Link href="/admin/login-activity" className="text-xs font-medium text-[#0D3B2E] hover:underline">View all</Link>
            </div>
            <ul className="space-y-3">
              {recentLogins.length === 0 && <li className="text-sm text-[#5A6B62]">No activity yet.</li>}
              {recentLogins.map((l, i) => (
                <li key={i} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate text-[#151D19]">{l.name ?? 'Unknown'}</span>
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
