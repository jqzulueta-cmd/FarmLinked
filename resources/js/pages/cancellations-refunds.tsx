import PageHeader, { StatusBadge } from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { useState } from 'react';

const breadcrumbs = [{ title: 'Cancellations & Refunds', href: '/cancellations-refunds' }];

const orderOptions: string[] = [];
const reasons = ['Ordered by mistake', 'Found a better price', 'Delivery too slow', 'Damaged or spoiled crops', 'Other'];

type Request = { id: number; order: string; reason: string; status: string };

export default function CancellationsRefunds() {
    const [requests, setRequests] = useState<Request[]>([]);
    const [order, setOrder] = useState(orderOptions[0] ?? '');
    const [reason, setReason] = useState(reasons[0]);
    const [note, setNote] = useState('');

    const submit = () => {
        if (!order) return;
        setRequests((r) => [{ id: Date.now(), order, reason, status: 'Under review' }, ...r]);
        setNote('');
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Cancellations & Refunds" />
            <div className="flex flex-col gap-4 p-4">
                <PageHeader title="Cancellations & Refunds" subtitle="Cancel an order or ask for a refund. The farmer reviews each request." />
                <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
                    <div className="flex h-fit flex-col gap-3 rounded-2xl border p-5 shadow-sm">
                        <h3 className="font-bold text-[#004839] dark:text-white">New request</h3>
                        {orderOptions.length === 0 ? (
                            <p className="text-sm text-muted-foreground">You have no orders to cancel or refund yet.</p>
                        ) : (
                            <label className="text-sm font-semibold">Order
                                <select value={order} onChange={(e) => setOrder(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-normal">
                                    {orderOptions.map((o) => <option key={o}>{o}</option>)}
                                </select>
                            </label>
                        )}
                        <label className="text-sm font-semibold">Reason
                            <select value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-normal">
                                {reasons.map((r) => <option key={r}>{r}</option>)}
                            </select>
                        </label>
                        <label className="text-sm font-semibold">Details
                            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-normal" />
                        </label>
                        <button
                            onClick={submit}
                            disabled={!order}
                            className="rounded-full bg-[#E5FB6E] py-3 text-sm font-bold text-[#004839] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Send request
                        </button>
                    </div>
                    <div className="flex flex-col gap-3">
                        {requests.length === 0 && (
                            <p className="rounded-2xl border p-8 text-center text-sm text-muted-foreground">No cancellation or refund requests yet.</p>
                        )}
                        {requests.map((r) => (
                            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 shadow-sm">
                                <div>
                                    <p className="font-bold text-[#004839] dark:text-white">{r.order}</p>
                                    <p className="text-sm text-muted-foreground">{r.reason}</p>
                                </div>
                                <StatusBadge status={r.status} />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}