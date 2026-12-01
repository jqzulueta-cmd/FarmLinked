import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Avatar, Badge, Page, Table, btnPrimary, date } from '@/components/admin-ui';

type U = { id: number; name: string; email: string; phone?: string | null; seller_status: string; created_at: string; suspended_at: string | null };

export default function Users({ buyers, farmers, couriers, filters }: {
  buyers: U[]; farmers: U[]; couriers: U[]; filters: { search?: string };
}) {
  const [tab, setTab] = useState<'buyers' | 'farmers' | 'couriers'>('buyers');
  const [search, setSearch] = useState(filters.search ?? '');
  const lists = { buyers, farmers, couriers };
  const list = lists[tab];
  const courier = useForm({ name: '', email: '', phone: '', password: '' });
  const field = 'h-10 rounded-lg border border-black/15 bg-white px-3 text-sm text-[#151D19]';

  const revoke = (u: U) =>
    confirm(`Remove farmer status from ${u.name}?`) &&
    router.post(`/admin/users/${u.id}/revoke`, {}, { preserveScroll: true });

  const suspend = (u: U) =>
    confirm(u.suspended_at ? `Lift the suspension on ${u.name}?` : `Suspend ${u.name}? They will be signed out and cannot sign in.`) &&
    router.post(`/admin/users/${u.id}/suspend`, {}, { preserveScroll: true });

  return (
    <>
      <Head title="Users" />
      <Page title="Users" subtitle="Buyers, approved sellers/farmers, and couriers.">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex w-full gap-1 rounded-full bg-black/5 p-1 sm:w-auto">
            {(['buyers', 'farmers', 'couriers'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold whitespace-nowrap capitalize transition sm:flex-none sm:px-5 ${
                  tab === t ? 'bg-[#0D3B2E] text-[#D4F34A]' : 'text-[#5A6B62] hover:text-[#151D19]'}`}>
                {t} ({lists[t].length})
              </button>
            ))}
          </div>
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && router.get('/admin/users', { search }, { preserveState: true, replace: true })}
            placeholder="Search name or email, then Enter"
            className="w-full rounded-xl border border-black/15 bg-white px-4 py-2 text-sm text-[#151D19] placeholder-black/30 focus:border-[#0D3B2E] focus:outline-none sm:w-72" />
        </div>

        {tab === 'couriers' && (
          <form
            onSubmit={(e) => { e.preventDefault(); courier.post('/admin/couriers', { preserveScroll: true, onSuccess: () => courier.reset() }); }}
            className="flex flex-wrap items-end gap-2 rounded-2xl border border-black/10 bg-white p-4 text-sm"
          >
            <p className="w-full font-semibold text-[#151D19]">
              Add a courier <span className="font-normal text-[#5A6B62]">(they sign in with this email and password and only see My deliveries)</span>
            </p>
            <input aria-label="Courier name" placeholder="Full name" required value={courier.data.name} onChange={(e) => courier.setData('name', e.target.value)} className={field} />
            <input aria-label="Courier email" type="email" placeholder="Email" required value={courier.data.email} onChange={(e) => courier.setData('email', e.target.value)} className={field} />
            <input aria-label="Courier phone" inputMode="numeric" placeholder="09XXXXXXXXX" required value={courier.data.phone} onChange={(e) => courier.setData('phone', e.target.value)} className={field} />
            <input aria-label="Courier password" type="password" placeholder="Password (8+ characters)" required value={courier.data.password} onChange={(e) => courier.setData('password', e.target.value)} className={field} />
            <button type="submit" disabled={courier.processing} className={btnPrimary}>Add courier</button>
            {Object.values(courier.errors)[0] && <p className="w-full text-red-600">{Object.values(courier.errors)[0]}</p>}
            {courier.recentlySuccessful && <p className="w-full text-green-700">Courier added.</p>}
          </form>
        )}

        <Table head={['User', 'Type', 'Joined', '']} rows={list.length} empty={`No ${tab} found.`}>
          {list.map((u) => (
            <tr key={u.id} className="hover:bg-black/[0.03]">
              <td className="px-5 py-4">
                <div className="flex items-center gap-3">
                  <Avatar name={u.name} />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#151D19]">{u.name}</p>
                    <p className="truncate text-xs text-[#5A6B62]">{u.email}</p>
                  </div>
                </div>
              </td>
              <td className="px-5 py-4">
                {tab === 'couriers' ? <Badge tone="amber">Courier{u.phone ? ` · ${u.phone}` : ''}</Badge>
                  : u.seller_status === 'approved' ? <Badge tone="green">Farmer</Badge>
                  : u.seller_status === 'pending' ? <Badge tone="amber">Buyer · applying</Badge>
                  : u.seller_status === 'rejected' ? <Badge tone="red">Buyer · rejected</Badge>
                  : <Badge tone="blue">Buyer</Badge>}
                {u.suspended_at && <> <Badge tone="red">Suspended</Badge></>}
              </td>
              <td className="px-5 py-4 text-[#5A6B62]">{date(u.created_at)}</td>
              <td className="px-5 py-4 text-right">
                <button onClick={() => suspend(u)} className="mr-4 text-xs font-medium text-red-600 hover:text-red-700">{u.suspended_at ? 'Unsuspend' : 'Suspend'}</button>
                {tab === 'farmers' && (
                  <button onClick={() => revoke(u)} className="text-xs font-medium text-red-600 hover:text-red-700">Revoke</button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Page>
    </>
  );
}
