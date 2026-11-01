import { Head, router } from '@inertiajs/react';
import { Avatar, Badge, Card, Page, Table, btnGhost, btnPrimary, date } from '@/components/admin-ui';

export default function Approvals({ pending, history }: { pending: any[]; history: any[] }) {
  const act = (id: number, action: 'approve' | 'reject') =>
    router.post(`/admin/approvals/${id}/${action}`, {}, { preserveScroll: true });

  return (
    <>
      <Head title="Approvals" />
      <Page title="Approvals" subtitle="Review users who applied to become sellers/farmers.">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {pending.length === 0 && (
            <Card className="col-span-full p-12 text-center text-[#727E6E]">No pending applications 🎉</Card>
          )}
          {pending.map((u) => (
            <Card key={u.id} className="space-y-4 p-5">
              <div className="flex items-center gap-3">
                <Avatar name={u.name} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#111]">{u.name}</p>
                  <p className="truncate text-xs text-[#727E6E]">{u.email}</p>
                </div>
              </div>
              <p className="text-xs text-[#727E6E]">Applied {date(u.created_at)}</p>
              <div className="flex gap-2">
                <button onClick={() => act(u.id, 'approve')} className={`${btnPrimary} flex-1`}>Approve</button>
                <button onClick={() => confirm('Reject this application?') && act(u.id, 'reject')}
                  className={`${btnGhost} flex-1`}>Reject</button>
              </div>
            </Card>
          ))}
        </div>

        <h2 className="pt-2 font-semibold text-[#111]">Recent decisions</h2>
        <Table head={['User', 'Decision', 'Date']} rows={history.length} empty="No decisions yet.">
          {history.map((u) => (
            <tr key={u.id} className="hover:bg-black/[0.03]">
              <td className="px-5 py-4">{u.name} <span className="text-xs text-[#727E6E]">{u.email}</span></td>
              <td className="px-5 py-4"><Badge tone={u.seller_status === 'approved' ? 'green' : 'red'}>{u.seller_status}</Badge></td>
              <td className="px-5 py-4 text-[#727E6E]">{date(u.updated_at)}</td>
            </tr>
          ))}
        </Table>
      </Page>
    </>
  );
}
