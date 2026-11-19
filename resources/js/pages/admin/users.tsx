import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Avatar, Badge, Page, Table, date } from '@/components/admin-ui';

type U = { id: number; name: string; email: string; seller_status: string; created_at: string };

export default function Users({ buyers, farmers, filters }: {
  buyers: U[]; farmers: U[]; filters: { search?: string };
}) {
  const [tab, setTab] = useState<'buyers' | 'farmers'>('buyers');
  const [search, setSearch] = useState(filters.search ?? '');
  const list = tab === 'buyers' ? buyers : farmers;

  const revoke = (u: U) =>
    confirm(`Remove farmer status from ${u.name}?`) &&
    router.post(`/admin/users/${u.id}/revoke`, {}, { preserveScroll: true });

  return (
    <>
      <Head title="Users" />
      <Page title="Users" subtitle="Regular buyers and approved sellers/farmers.">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex w-full gap-1 rounded-full bg-black/5 p-1 sm:w-auto">
            {(['buyers', 'farmers'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`flex-1 rounded-full px-5 py-2 text-sm font-semibold capitalize transition sm:flex-none ${
                  tab === t ? 'bg-[#0D3B2E] text-[#D4F34A]' : 'text-[#5A6B62] hover:text-[#151D19]'}`}>
                {t} ({t === 'buyers' ? buyers.length : farmers.length})
              </button>
            ))}
          </div>
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && router.get('/admin/users', { search }, { preserveState: true, replace: true })}
            placeholder="Search name or email, then Enter"
            className="w-full rounded-xl border border-black/15 bg-white px-4 py-2 text-sm text-[#151D19] placeholder-black/30 focus:border-[#0D3B2E] focus:outline-none sm:w-72" />
        </div>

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
                {u.seller_status === 'approved' ? <Badge tone="green">Farmer</Badge>
                  : u.seller_status === 'pending' ? <Badge tone="amber">Buyer · applying</Badge>
                  : u.seller_status === 'rejected' ? <Badge tone="red">Buyer · rejected</Badge>
                  : <Badge tone="blue">Buyer</Badge>}
              </td>
              <td className="px-5 py-4 text-[#5A6B62]">{date(u.created_at)}</td>
              <td className="px-5 py-4 text-right">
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
