import PageHeader, { StatusBadge } from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { useState } from 'react';

const breadcrumbs = [{ title: 'My Pre-orders', href: '/pre-orders' }];

type PreOrder = { id: number; crop: string; farmer: string; qty: string; ready: string; status: string };

const initial: PreOrder[] = [];

export default function PreOrders() {
    const [rows, setRows] = useState(initial);
    const cancel = (id: number) => setRows((r) => r.map((x) => (x.id === id ? { ...x, status: 'Cancelled' } : x)));

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="My Pre-orders" />
            <div className="flex flex-col gap-4 p-4">
                <PageHeader title="My Pre-orders" subtitle="Crops you reserved before harvest." />
                <div className="overflow-x-auto rounded-2xl border">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-[#0D3B2E] text-white">
                            <tr>
                                <th className="px-4 py-3">Pre-order</th>
                                <th className="px-4 py-3">Crop</th>
                                <th className="px-4 py-3">Farmer</th>
                                <th className="px-4 py-3">Quantity</th>
                                <th className="px-4 py-3">Ready</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r) => (
                                <tr key={r.id} className="border-t">
                                    <td className="px-4 py-3 font-semibold">#{r.id}</td>
                                    <td className="px-4 py-3">{r.crop}</td>
                                    <td className="px-4 py-3">{r.farmer}</td>
                                    <td className="px-4 py-3">{r.qty}</td>
                                    <td className="px-4 py-3">{r.ready}</td>
                                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                                    <td className="px-4 py-3 text-right">
                                        {r.status === 'Pending' && (
                                            <button onClick={() => cancel(r.id)} className="text-sm font-semibold text-red-600 hover:underline">Cancel</button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {rows.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">No pre-orders yet.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}
