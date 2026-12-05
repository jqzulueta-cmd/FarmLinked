import PageHeader from '@/components/page-header';
import PayoutAccount, { type PayoutInfo } from '@/components/payout-account';
import { StatCard } from '@/components/seller-ui';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { Wallet } from 'lucide-react';

const breadcrumbs = [{ title: 'Sales & Earnings', href: '/farmer/earnings' }];

type Row = { id: number; number: string; buyer: string | null; items: string; gross: number; commission: number; net: number; status: string; mode: string; when: string };
type Props = {
    stats: { sales: number; commission: number; net: number; paid_online: number; held: number; cash_sales: number; owed: number; refunded: number; orders: number };
    months: { label: string; net: number }[];
    top: { name: string; total: number; orders: number }[];
    rows: Row[];
    payout: PayoutInfo;
};

const peso = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const badge: Record<string, [string, string]> = {
    holding: ['Held until buyer confirms', 'bg-sky-100 text-sky-800'],
    released: ['Paid to you', 'bg-green-100 text-green-800'],
    commission_due: ['Cash: commission owed', 'bg-amber-100 text-amber-800'],
    collected: ['Cash: settled', 'bg-green-100 text-green-800'],
    refunded: ['Refunded', 'bg-red-100 text-red-800'],
};

export default function FarmerEarnings({ stats, months, top, rows, payout }: Props) {
    const max = Math.max(...months.map((m) => m.net), 1);
    const card = 'fl-panel p-4 dark:bg-card';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Sales & Earnings" />
            <div className="flex flex-col gap-5">
                <PageHeader title="Sales & Earnings" subtitle="What you sold, what FarmLinked kept (5%), and what you take home." />
                <PayoutAccount payout={payout} title="Payout account" purpose="Where FarmLinked sends your money for online orders." required />

                {stats.orders === 0 && rows.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 fl-panel p-10 text-center dark:bg-card">
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#22C55E] text-[#0D3B2E]">
                            <Wallet className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <p className="text-base font-bold text-[#0D3B2E] dark:text-white">No sales yet</p>
                        <p className="max-w-sm text-sm text-muted-foreground">When buyers order your products, your sales and payouts are listed here.</p>
                        <Link href="/farmer/products/create" className="rounded-full bg-[#0D3B2E] px-6 py-2.5 text-sm font-bold text-white hover:brightness-125">
                            Add product
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="grid gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                            <StatCard strong label="You take home" value={peso(stats.net)} hint="after the 5% commission" />
                            <StatCard label={`Total sales (${stats.orders} orders)`} value={peso(stats.sales)} />
                            <StatCard label="FarmLinked commission" value={peso(stats.commission)} />
                            <StatCard label="Refunded to buyers" value={peso(stats.refunded)} />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className={card}>
                                <p className="text-xs text-muted-foreground">Paid to you online</p>
                                <p className="text-xl font-bold">{peso(stats.paid_online)}</p>
                                <p className="text-xs text-muted-foreground">Released when the buyer confirms receipt. {peso(stats.held)} is still held.</p>
                            </div>
                            <div className={`${card} ${stats.owed > 0 ? 'border-amber-300' : ''}`}>
                                <p className="text-xs text-muted-foreground">Cash orders: you collected {peso(stats.cash_sales)}</p>
                                <p className="text-xl font-bold">{peso(stats.owed)} commission still owed to FarmLinked</p>
                                <p className="text-xs text-muted-foreground">Pay it to FarmLinked; the admin marks it collected.</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[1.4fr_1fr]">
                            <div className={card}>
                                <h2 className="mb-3 font-semibold">Take-home, last 6 months</h2>
                                <div className="flex h-40 items-end gap-1.5 sm:gap-3">
                                    {months.map((m) => (
                                        <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                                            <span className="text-[10px] text-muted-foreground">{m.net > 0 ? peso(m.net).replace('.00', '') : ''}</span>
                                            <div className="w-full rounded-t-lg bg-[#0D3B2E] dark:bg-[#22C55E]" style={{ height: `${Math.max((m.net / max) * 100, m.net > 0 ? 4 : 1)}%`, opacity: m.net > 0 ? 1 : 0.2 }} />
                                            <span className="text-xs">{m.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className={card}>
                                <h2 className="mb-3 font-semibold">Best sellers</h2>
                                {top.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">Nothing yet.</p>
                                ) : (
                                    <ol className="space-y-2 text-sm">
                                        {top.map((t, i) => (
                                            <li key={t.name} className="flex justify-between gap-2">
                                                <span>
                                                    {i + 1}. {t.name} <span className="text-xs text-muted-foreground">({t.orders} orders)</span>
                                                </span>
                                                <span className="font-semibold">{peso(t.total)}</span>
                                            </li>
                                        ))}
                                    </ol>
                                )}
                            </div>
                        </div>

                        <div className={card}>
                            <h2 className="mb-3 font-semibold">Recent transactions</h2>
                            <ul className="divide-y text-sm sm:hidden">
                                {rows.map((r) => {
                                    const [text, tone] = badge[r.status] ?? [r.status, 'bg-neutral-100 text-neutral-700'];
                                    return (
                                        <li key={r.id} className="space-y-1 py-3">
                                            <div className="flex justify-between gap-3">
                                                <span className="font-mono text-xs font-bold">{r.number}</span>
                                                <span className={`font-bold ${r.status === 'refunded' ? 'line-through' : ''}`}>{peso(r.net)}</span>
                                            </div>
                                            <p>{r.items}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {r.buyer ?? 'Buyer'} · {r.when} · Sale {peso(r.gross)}, commission {peso(r.commission)}
                                            </p>
                                            <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${tone}`}>{text}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                            <div className="hidden overflow-x-auto sm:block">
                                <table className="w-full min-w-[640px] text-left text-sm">
                                    <thead className="text-xs text-muted-foreground uppercase">
                                        <tr>
                                            <th className="py-2 pr-3">Order</th>
                                            <th className="py-2 pr-3">Items</th>
                                            <th className="py-2 pr-3 text-right">Sale</th>
                                            <th className="py-2 pr-3 text-right">Commission</th>
                                            <th className="py-2 pr-3 text-right">You get</th>
                                            <th className="py-2">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {rows.map((r) => {
                                            const [text, tone] = badge[r.status] ?? [r.status, 'bg-neutral-100 text-neutral-700'];
                                            return (
                                                <tr key={r.id} className={r.status === 'refunded' ? 'text-muted-foreground line-through decoration-1' : ''}>
                                                    <td className="py-2 pr-3">
                                                        <span className="font-mono text-xs">{r.number}</span>
                                                        <span className="block text-xs text-muted-foreground no-underline">
                                                            {r.buyer ?? 'Buyer'} · {r.when}
                                                        </span>
                                                    </td>
                                                    <td className="py-2 pr-3">{r.items}</td>
                                                    <td className="py-2 pr-3 text-right">{peso(r.gross)}</td>
                                                    <td className="py-2 pr-3 text-right">{peso(r.commission)}</td>
                                                    <td className="py-2 pr-3 text-right font-semibold">{peso(r.net)}</td>
                                                    <td className="py-2">
                                                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold no-underline ${tone}`}>{text}</span>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </AppLayout>
    );
}
