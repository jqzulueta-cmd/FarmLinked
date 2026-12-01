import PageHeader, { StatusBadge } from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';

const breadcrumbs = [{ title: 'My Pre-orders', href: '/pre-orders' }];

type PreOrder = { id: number; order_id: number; number: string; crop: string; farmer: string; qty: string; ready: string; status: string };

export default function PreOrders({ rows }: { rows: PreOrder[] }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="My Pre-orders" />
            <div className="flex flex-col gap-4 p-4">
                <PageHeader title="My Pre-orders" subtitle="Crops you reserved before harvest." />
                <div className="overflow-x-auto rounded-2xl border">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-[#0D3B2E] text-white">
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
                                        <Link href={`/orders/${r.order_id}/confirmation`} className="text-sm font-semibold text-[#0D3B2E] hover:underline dark:text-[#D4F34A]">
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
