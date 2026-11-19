import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';

const breadcrumbs = [{ title: 'Cancellations & Refunds', href: '/cancellations-refunds' }];

type Dispute = { id: number; order_id: number; order: string; seller: string | null; reason: string; status: 'open' | 'escalated' | 'refunded' | 'rejected'; seller_response: string | null; resolution_note: string | null; when: string };
type Cancelled = { id: number; order: string; total: number; when: string; refunded: boolean };

const tone: Record<string, string> = { open: 'bg-amber-100 text-amber-800', escalated: 'bg-sky-100 text-sky-800', refunded: 'bg-green-100 text-green-800', rejected: 'bg-red-100 text-red-800' };
const label: Record<string, string> = { open: 'Waiting for the seller', escalated: 'With FarmLinked admin', refunded: 'Refunded', rejected: 'Closed, no refund' };

export default function CancellationsRefunds({ disputes, cancelled }: { disputes: Dispute[]; cancelled: Cancelled[] }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Cancellations & Refunds" />
            <div className="flex flex-col gap-5">
                <PageHeader title="Cancellations & Refunds" subtitle="Cancel an order before the seller accepts it, or report a problem after. Open the order's receipt to do either." />

                <section className="space-y-3">
                    <h2 className="font-semibold">Reports ({disputes.length})</h2>
                    {disputes.length === 0 ? (
                        <p className="rounded-2xl border bg-white p-8 text-center text-sm text-muted-foreground dark:bg-neutral-900">
                            No reports. If something is wrong with an order, open it from <Link href="/orders" className="font-semibold text-[#0D3B2E] underline dark:text-[#D4F34A]">Orders</Link> and tap “Report a problem”.
                        </p>
                    ) : (
                        disputes.map((d) => (
                            <div key={d.id} className="space-y-1 rounded-2xl border bg-white p-4 text-sm dark:bg-neutral-900">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="font-semibold">
                                        #{d.id} · {d.order} · {d.seller ?? 'Seller'}
                                    </p>
                                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${tone[d.status]}`}>{label[d.status]}</span>
                                </div>
                                <p className="text-muted-foreground">{d.reason}</p>
                                {d.seller_response && <p className="text-muted-foreground">Seller said: “{d.seller_response}”</p>}
                                {d.resolution_note && <p className="text-muted-foreground">Decision: “{d.resolution_note}”</p>}
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>{d.when}</span>
                                    <Link href={`/orders/${d.order_id}/confirmation`} className="font-semibold text-[#0D3B2E] underline dark:text-[#D4F34A]">
                                        View order
                                    </Link>
                                </div>
                            </div>
                        ))
                    )}
                </section>

                <section className="space-y-3">
                    <h2 className="font-semibold">Cancelled orders ({cancelled.length})</h2>
                    {cancelled.length === 0 ? (
                        <p className="rounded-2xl border bg-white p-6 text-center text-sm text-muted-foreground dark:bg-neutral-900">No cancelled orders.</p>
                    ) : (
                        cancelled.map((o) => (
                            <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-white p-4 text-sm dark:bg-neutral-900">
                                <span>
                                    <span className="font-semibold">{o.order}</span> · ₱{o.total.toLocaleString()} · {o.when}
                                </span>
                                <span className="flex items-center gap-3">
                                    <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-bold text-green-800">{o.refunded ? 'Refunded in full' : 'Cancelled (no payment taken)'}</span>
                                    <Link href={`/orders/${o.id}/confirmation`} className="text-xs font-semibold text-[#0D3B2E] underline dark:text-[#D4F34A]">
                                        View
                                    </Link>
                                </span>
                            </div>
                        ))
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
