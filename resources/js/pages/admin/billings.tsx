import { Head } from '@inertiajs/react';
import { Badge, Page, Stat, Table, date, peso } from '@/components/admin-ui';

export default function Billings({ billings, totals }: {
  billings: any[]; totals: { paid: number; pending: number; count: number };
}) {
  return (
    <>
      <Head title="Billings" />
      <Page title="Billings" subtitle="Payments and transactions.">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          <Stat label="Collected" value={peso(totals.paid)} accent />
          <Stat label="Pending" value={peso(totals.pending)} />
          <Stat label="Transactions" value={totals.count} />
        </div>
        <Table head={['Reference', 'User', 'Amount', 'Status', 'Date']} rows={billings.length} empty="No billings yet.">
          {billings.map((b) => (
            <tr key={b.id} className="hover:bg-black/[0.03]">
              <td className="px-5 py-4 font-mono text-xs text-[#727E6E]">{b.reference}</td>
              <td className="px-5 py-4">{b.name ?? '—'}</td>
              <td className="px-5 py-4 font-medium">{peso(b.amount)}</td>
              <td className="px-5 py-4">
                <Badge tone={b.status === 'paid' ? 'green' : b.status === 'pending' ? 'amber' : 'red'}>{b.status}</Badge>
              </td>
              <td className="px-5 py-4 text-[#727E6E]">{date(b.created_at)}</td>
            </tr>
          ))}
        </Table>
      </Page>
    </>
  );
}
