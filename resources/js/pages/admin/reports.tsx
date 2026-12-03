import { ask } from '@/lib/ask';
import { Head, Link, router } from '@inertiajs/react';
import { Badge, Card, Page, Stat } from '@/components/admin-ui';
import { useState } from 'react';

type Row = {
  id: number;
  reporter: string | null;
  user_id: number;
  user: string | null;
  suspended: boolean;
  product: { id: number; name: string; status: string } | null;
  reason: string;
  details: string | null;
  status: 'open' | 'dismissed' | 'warned' | 'hidden' | 'suspended';
  admin_note: string | null;
  when: string;
};

const tone = { open: 'amber', dismissed: 'gray', warned: 'amber', hidden: 'red', suspended: 'red' } as const;

export default function Reports({ reports }: { reports: Row[] }) {
  const act = async (r: Row, action: 'warn' | 'hide' | 'suspend' | 'dismiss') => {
    const label = { warn: 'warn this user', hide: 'remove this listing from the shop', suspend: 'suspend this account', dismiss: 'dismiss this report' }[action];
    const note = await ask({
      title: `Are you sure you want to ${label}?`,
      action: 'Yes, continue',
      danger: action !== 'dismiss',
      input: action === 'dismiss' ? undefined : { label: 'Note for the record (the user sees it on a warning)' },
    });
    if (note === null) return;
    router.post(`/admin/reports/${r.id}`, { action, note }, { preserveScroll: true });
  };
  const open = reports.filter((r) => r.status === 'open');
  // the three number cards are also filters; clicking the selected one again shows everything
  const [filter, setFilter] = useState<'all' | 'open' | 'handled' | 'suspended'>('all');
  const shown = reports.filter((r) => filter === 'all' || (filter === 'open' ? r.status === 'open' : filter === 'handled' ? r.status !== 'open' : r.suspended));
  const cards = [
    { key: 'open', label: 'Open', value: open.length, accent: open.length > 0 },
    { key: 'handled', label: 'Handled', value: reports.length - open.length, accent: false },
    { key: 'suspended', label: 'Suspended accounts', value: new Set(reports.filter((r) => r.suspended).map((r) => r.user_id)).size, accent: false },
  ] as const;

  return (
    <>
      <Head title="Reports" />
      <Page title="Reports" subtitle="Reports against users and listings. Warn the user, hide the listing, suspend the account, or dismiss.">
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {cards.map((c) => (
            <button
              key={c.key}
              type="button"
              aria-pressed={filter === c.key}
              onClick={() => setFilter(filter === c.key ? 'all' : c.key)}
              className={`grid cursor-pointer rounded-2xl text-left ${filter === c.key ? '[&>*]:!border-2 [&>*]:!border-[#0D3B2E] [&>*]:!bg-[#22C55E] [&_p]:!text-[#0D3B2E]' : ''}`}
            >
              <Stat label={c.label} value={c.value} accent={c.accent} />
            </button>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {shown.length === 0 && (
            <Card className="col-span-full p-12 text-center text-[#5A6B62]">
              {{ all: 'No reports yet.', open: 'No open reports.', handled: 'No handled reports yet.', suspended: 'No reports against suspended accounts.' }[filter]}
            </Card>
          )}
          {shown.map((r) => (
            <Card key={r.id} className="space-y-2 p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-[#151D19]">{r.reason}</p>
                <Badge tone={tone[r.status]}>{r.status}</Badge>
              </div>
              <p className="text-sm text-[#151D19]/80">
                Against <b>{r.user ?? 'Unknown'}</b>
                {r.suspended && ' (suspended)'}
                {r.product && (
                  <>
                    {' '}· listing{' '}
                    <Link href={`/products/${r.product.id}`} className="underline">{r.product.name}</Link> ({r.product.status})
                  </>
                )}
              </p>
              {r.details && <p className="text-sm text-[#151D19]/70">{r.details}</p>}
              <p className="text-xs text-[#5A6B62]">Reported by {r.reporter ?? 'Unknown'} · {r.when}</p>
              {r.admin_note && <p className="text-xs text-[#5A6B62]">Admin note: {r.admin_note}</p>}
              {r.status === 'open' && (
                <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium">
                  <button onClick={() => act(r, 'warn')} className="text-[#0D3B2E] hover:underline">Warn</button>
                  {r.product && <button onClick={() => act(r, 'hide')} className="text-red-600 hover:underline">Hide listing</button>}
                  <button onClick={() => act(r, 'suspend')} className="text-red-600 hover:underline">Suspend account</button>
                  <button onClick={() => act(r, 'dismiss')} className="text-[#5A6B62] hover:underline">Dismiss</button>
                </div>
              )}
            </Card>
          ))}
        </div>
      </Page>
    </>
  );
}
