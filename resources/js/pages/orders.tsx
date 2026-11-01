import PageHeader, { StatusBadge } from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { useState } from 'react';

const breadcrumbs = [{ title: 'Orders & Receipts', href: '/orders' }];

type Order = { id: string; date: string; status: string; items: { name: string; qty: number; price: number }[] };

const orders: Order[] = [];

const total = (items: { qty: number; price: number }[]) => items.reduce((s, i) => s + i.qty * i.price, 0);

export default function Orders() {
    const [open, setOpen] = useState<string | null>(null);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Orders & Receipts" />
            <div className="flex flex-col gap-4 p-4">
                <PageHeader title="Orders & Receipts" subtitle="Your orders. Payment is cash on delivery." />
                <div className="flex flex-col gap-3">
                    {orders.length === 0 && (
                        <p className="rounded-2xl border p-8 text-center text-sm text-muted-foreground">No orders yet.</p>
                    )}
                    {orders.map((o) => (
                        <div key={o.id} className="rounded-2xl border p-5 shadow-sm">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <p className="font-bold text-[#004839] dark:text-white">{o.id}</p>
                                    <p className="text-sm text-muted-foreground">{o.date}</p>
                                </div>
                                <div className="flex items-center gap-4">
                                    <StatusBadge status={o.status} />
                                    <p className="font-bold">₱{total(o.items).toLocaleString()}</p>
                                    <button onClick={() => setOpen(open === o.id ? null : o.id)} className="rounded-full bg-[#E5FB6E] px-4 py-2 text-sm font-semibold text-[#004839]">
                                        {open === o.id ? 'Hide receipt' : 'View receipt'}
                                    </button>
                                </div>
                            </div>
                            {open === o.id && (
                                <div className="mt-4 border-t pt-4 text-sm">
                                    {o.items.map((i) => (
                                        <div key={i.name} className="flex justify-between py-1">
                                            <span>{i.name} × {i.qty} kg</span>
                                            <span>₱{(i.qty * i.price).toLocaleString()}</span>
                                        </div>
                                    ))}
                                    <div className="mt-2 flex justify-between border-t pt-2 font-bold">
                                        <span>Total</span>
                                        <span>₱{total(o.items).toLocaleString()}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}