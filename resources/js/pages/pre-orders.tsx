import PageHeader, { StatusBadge } from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';

const breadcrumbs = [{ title: 'My Pre-orders', href: '/pre-orders' }];

type PreOrder = { id: number; order_id: number; number: string; crop: string; farmer: string; qty: string; ready: string; status: string };

export default function PreOrders({ rows }: { rows: PreOrder[] }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="My Pre-orders" />
            <div className="flex flex-col gap-5">
                <PageHeader title="My Pre-orders" subtitle="Crops you reserved before harvest." />
                {/* phones: one card per pre-order instead of a wide table */}
                <ul className="space-y-3 md:hidden">
                    {rows.map((r) => (
                        <li key={r.id} className="fl-panel p-4 text-sm">
                            <div className="flex items-start justify-between gap-3">
                                <p className="font-bold">{r.crop}</p>
                                <StatusBadge status={r.status} />
                            </div>
                            <p className="text-muted-foreground">
                                {r.farmer} · {r.qty}
                            </p>
                            <p className="text-muted-foreground">Harvest: {r.ready}</p>
                            <div className="mt-2 flex items-center justify-between border-t pt-2">
                                <span className="font-semibold">{r.number}</span>
                                <Link href={`/orders/${r.order_id}/confirmation`} className="py-1 font-bold underline">
                                    Track
                                </Link>
                            </div>
                        </li>
                    ))}
                    {rows.length === 0 && (
                        <li className="fl-panel p-6 text-center text-sm text-muted-foreground">
                            No pre-orders yet. Order a future harvest from{' '}
                            <Link href="/upcoming-harvests" className="underline">
                                Upcoming Harvests
                            </Link>
                            .
                        </li>
                    )}
                </ul>
                <div className="fl-panel hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-[#EDF6EF] text-xs font-bold tracking-wide text-[#5A6B62] uppercase dark:bg-white/5 dark:text-white/70">
                            <tr>
                                <th className="px-4 py-3">Order</th>
                                <th className="px-4 py-3">Crop</th>
                                <th className="px-4 py-3">Farmer</th>
                                <th className="px-4 py-3">Quantity</th>
                                <th className="px-4 py-3">Harvest</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r) => (
                                <tr key={r.id} className="border-t">
                                    <td className="px-4 py-3 font-semibold">{r.number}</td>
                                    <td className="px-4 py-3">{r.crop}</td>
                                    <td className="px-4 py-3">{r.farmer}</td>
                                    <td className="px-4 py-3">{r.qty}</td>
                                    <td className="px-4 py-3">{r.ready}</td>
                                    <td className="px-4 py-3">
                                        <StatusBadge status={r.status} />
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <Link href={`/orders/${r.order_id}/confirmation`} className="inline-block py-2 text-sm font-semibold text-[#0D3B2E] hover:underline dark:text-[#22C55E]">
                                            Track
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                            {rows.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                                        No pre-orders yet. Products with a future harvest date can be ordered from{' '}
                                        <Link href="/upcoming-harvests" className="underline">
                                            Upcoming Harvests
                                        </Link>
                                        .
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}
