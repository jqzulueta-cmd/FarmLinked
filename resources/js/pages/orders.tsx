import type { PickupPoint } from '@/components/pickup-points';
import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, Link } from '@inertiajs/react';
import { MapPin } from 'lucide-react';

const breadcrumbs = [{ title: 'Orders & Receipts', href: '/orders' }];

type Order = {
    id: number;
    number: string;
    placed: string;
    total: number;
    total_kg: number;
    fulfillment: string;
    pickup_points: PickupPoint[];
    status: string;
    payment_method: string;
    payment_status: string;
    can_review: boolean;
    items: { id: number; seller: string; name: string; unit: string; quantity: number; product_id: number | null; reviewed: boolean }[];
};

const fmt = (n: number) => Math.round(n * 100) / 100;

const paymentText = (o: Order) => {
    if (o.status === 'cancelled') return o.payment_status === 'refunded' ? 'Cancelled, refunded' : 'Cancelled';
    if (o.payment_method === 'cod') return o.fulfillment === 'pickup' ? 'Pay at pickup' : 'Cash on delivery';
    if (o.payment_status === 'paid') return 'Paid online';
    return 'Online payment: not paid yet';
};

const badge = (o: Order) =>
    o.status === 'cancelled' ? 'bg-red-100 text-red-700' : o.payment_method === 'online' && o.payment_status !== 'paid' ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700';

const steps = ['Placed', 'Confirmed', 'Shipped'];
const stepIndex = (status: string) => (status === 'shipped' ? 2 : status === 'confirmed' ? 1 : 0);

function Progress({ status }: { status: string }) {
    const at = stepIndex(status);
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            {steps.map((s, i) => (
                <span
                    key={s}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${i <= at ? 'bg-[#0D3B2E] text-[#D4F34A]' : 'bg-muted text-muted-foreground'}`}
                >
                    {s}
                </span>
            ))}
        </div>
    );
}

export default function Orders({ orders }: { orders: Order[] }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Orders & Receipts" />
            <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
                <div>
                    <h1 className="text-2xl font-bold text-[#0D3B2E] dark:text-white">Orders & Receipts</h1>
                    <p className="text-sm text-muted-foreground">Every order you placed. Open one to see its receipt.</p>
                </div>

                {orders.length === 0 ? (
                    <div className="rounded-2xl border p-10 text-center">
                        <p className="text-sm text-muted-foreground">You have no orders yet.</p>
                        <Link href="/dashboard" className="mt-4 inline-block rounded-full bg-[#D4F34A] px-6 py-2.5 text-sm font-bold text-[#0D3B2E]">
                            Browse products
                        </Link>
                    </div>
                ) : (
                    orders.map((o) => (
                        <div key={o.id} className="space-y-3 rounded-2xl border p-4">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                    <p className="font-bold">{o.number}</p>
                                    <p className="text-xs text-muted-foreground">{o.placed}</p>
                                </div>
                                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge(o)}`}>{paymentText(o)}</span>
                            </div>

                            <ul className="space-y-0.5 text-sm">
                                {o.items.map((i) => (
                                    <li key={i.id}>
                                        {i.name} · {i.quantity} {unitLabel(i.unit)} <span className="text-muted-foreground">· by {i.seller}</span>
                                        {o.can_review && i.product_id && (
                                            <>
                                                {' · '}
                                                {i.reviewed ? (
                                                    <span className="text-green-700">Reviewed</span>
                                                ) : (
                                                    <Link href={`/products/${i.product_id}#reviews-h`} className="font-semibold text-[#0D3B2E] underline dark:text-[#D4F34A]">
                                                        Write a review
                                                    </Link>
                                                )}
                                            </>
                                        )}
                                    </li>
                                ))}
                            </ul>

                            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                                <div className="space-y-1.5 text-xs text-muted-foreground">
                                    <Progress status={o.status} />
                                    <span>
                                        {o.fulfillment === 'pickup' ? 'Pickup' : 'Delivery'} · {fmt(o.total_kg)} kg
                                    </span>
                                    {o.pickup_points.map((p) => (
                                        <span key={p.seller} className="flex items-center gap-1">
                                            <MapPin className="h-3 w-3" aria-hidden="true" />
                                            {p.seller}: {p.address ?? 'meet-up not set yet'}
                                            {p.note ? ` (${p.note})` : ''}
                                        </span>
                                    ))}
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="text-lg font-bold">₱{o.total.toLocaleString()}</span>
                                    <Link
                                        href={`/orders/${o.id}/confirmation`}
                                        className="rounded-full bg-[#D4F34A] px-4 py-2 text-sm font-bold text-[#0D3B2E] hover:brightness-95"
                                    >
                                        {o.payment_method === 'online' && o.payment_status !== 'paid' ? 'Pay now' : 'View receipt'}
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </AppLayout>
    );
}