import { confirmAsk, notify } from '@/lib/ask';
import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Avatar, Badge, Page, Table, date } from '@/components/admin-ui';

type U = { id: number; name: string; email: string; seller_status: string; created_at: string; suspended_at: string | null };
// note = "Name <email> (role)", saved when the account was deleted
type D = { id: number; role: string; created_at: string; account_deleted_at: string; note: string | null; orders_count: number; sales_count: number };
type Tab = 'buyers' | 'farmers' | 'couriers' | 'deleted';

export default function Users({ buyers, farmers, couriers, deleted, filters }: {
  buyers: U[]; farmers: U[]; couriers: U[]; deleted: D[]; filters: { search?: string };
}) {
  // the bell links here with ?tab=deleted
  const [tab, setTab] = useState<Tab>(() => (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab') === 'deleted' ? 'deleted' : 'buyers'));
  const [search, setSearch] = useState(filters.search ?? '');
  const lists = { buyers, farmers, couriers };
  const counts = { buyers: buyers.length, farmers: farmers.length, couriers: couriers.length, deleted: deleted.length };

  const revoke = async (u: U) =>
    (await confirmAsk({
      title: `Remove seller access from ${u.name}?`,
      message: 'They become a buyer and can still log in. Their products are hidden and orders they have not accepted are refunded. They can apply to sell again.',
      action: 'Remove seller access',
      danger: true,
    })) &&
    router.post(`/admin/users/${u.id}/revoke`, {}, { preserveScroll: true });

  const demote = async (u: U) =>
    (await confirmAsk({
      title: `Remove courier access from ${u.name}?`,
      message: 'They stop being a courier and can still log in and shop. Their past deliveries stay. They can apply as a courier again.',
      action: 'Remove courier access',
      danger: true,
    })) &&
    router.post(`/admin/users/${u.id}/revoke`, {}, { preserveScroll: true, onError: (e) => void notify(e.courier ?? 'Could not change this account.') });

  const suspend = async (u: U) =>
    (await confirmAsk(u.suspended_at ? { title: `Unblock ${u.name}?`, message: 'They can log in again.', action: 'Unblock' } : { title: `Block ${u.name}'s account?`, message: 'They will be signed out and cannot log in until you unblock them.', action: 'Block account', danger: true })) &&
    router.post(`/admin/users/${u.id}/suspend`, {}, { preserveScroll: true });

  return (
    <>
      <Head title="Users" />
      <Page title="Users" subtitle="Buyers, approved sellers/farmers, couriers, and deleted accounts.">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex w-full gap-1 overflow-x-auto rounded-full bg-black/5 p-1 lg:w-auto">
            {(['buyers', 'farmers', 'couriers', 'deleted'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`flex-1 whitespace-nowrap rounded-full px-2 py-2 text-sm font-semibold capitalize transition sm:px-5 lg:flex-none ${
                  tab === t ? 'bg-[#0D3B2E] text-[#22C55E]' : 'text-[#5A6B62] hover:text-[#151D19]'}`}>
                {t} ({counts[t]})
              </button>
            ))}
          </div>
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && router.get('/admin/users', { search }, { preserveState: true, replace: true })}
            placeholder="Search name or email, then Enter"
            className="w-full rounded-xl border border-black/15 bg-white px-4 py-2 text-sm text-[#151D19] placeholder-black/30 focus:border-[#0D3B2E] focus:outline-none lg:w-72" />
        </div>

        {tab === 'deleted' ? (
          <Table head={['Who it was', 'Type', 'Joined', 'Deleted', 'History kept']} rows={deleted.length} empty="No deleted accounts.">
            {deleted.map((d) => (
              <tr key={d.id} className="hover:bg-black/[0.03]">
                <td className="px-5 py-4">
                  <p className="font-medium text-[#151D19]">{d.note ?? 'Unknown'}</p>
                  <p className="text-xs text-[#5A6B62]">User #{d.id}</p>
                </td>
                <td className="px-5 py-4"><Badge tone="gray">{d.role}</Badge></td>
                <td className="px-5 py-4 text-[#5A6B62]">{date(d.created_at)}</td>
                <td className="px-5 py-4 text-[#5A6B62]">{date(d.account_deleted_at)}</td>
                <td className="px-5 py-4 text-[#5A6B62]">{d.orders_count} orders · {d.sales_count} sales</td>
              </tr>
            ))}
          </Table>
        ) : (
          <Table head={['User', 'Type', 'Joined', '']} rows={lists[tab].length} empty={`No ${tab} found.`}>
            {lists[tab].map((u) => (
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
                  {tab === 'couriers' ? <Badge tone="amber">Courier</Badge>
                    : u.seller_status === 'approved' ? <Badge tone="green">Farmer</Badge>
                    : u.seller_status === 'pending' ? <Badge tone="amber">Buyer · applying</Badge>
                    : u.seller_status === 'rejected' ? <Badge tone="red">Buyer · rejected</Badge>
                    : <Badge tone="blue">Buyer</Badge>}
                  {u.suspended_at && <> <Badge tone="red">Blocked</Badge></>}
                </td>
                <td className="px-5 py-4 text-[#5A6B62]">{date(u.created_at)}</td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap justify-end gap-2">
                    {tab === 'farmers' && (
                      <button onClick={() => revoke(u)} title="Becomes a buyer. Products are hidden; they can apply again."
                        className="rounded-full border border-amber-600/40 px-3 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-50">
                        Remove seller access
                      </button>
                    )}
                    {tab === 'couriers' && (
                      <button onClick={() => demote(u)} title="Becomes a buyer. Past deliveries stay; they can apply again."
                        className="rounded-full border border-amber-600/40 px-3 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-50">
                        Remove courier access
                      </button>
                    )}
                    <button onClick={() => suspend(u)} title={u.suspended_at ? 'They can log in again.' : "Can't log in until unblocked."}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${u.suspended_at ? 'border-[#0D3B2E]/30 text-[#0D3B2E] hover:bg-[#22C55E]/20' : 'border-red-600/40 text-red-600 hover:bg-red-50'}`}>
                      {u.suspended_at ? 'Unblock' : 'Block account'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Page>
    </>
  );
}
