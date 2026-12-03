import { confirmAsk } from '@/lib/ask';
import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { phoneDigits } from '@/lib/limits';
import { Head, router, usePage, useForm } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';

type Delivery = { id: number; number: string; buyer: string; date: string | null; status: string; note: string | null };
type Courier = { id: number; name: string; email: string | null; phone: string | null; shared: boolean; suspended: boolean; deactivated: boolean; rating: { avg: number; count: number } | null; deliveries: Delivery[] };

const tones: Record<string, string> = {
    Delivered: 'bg-green-100 text-green-800',
    'On the way': 'bg-amber-100 text-amber-800',
    Failed: 'bg-red-100 text-red-800',
    Refunded: 'bg-neutral-100 text-neutral-700',
};

const card = 'space-y-4 fl-panel p-4 sm:p-5';
const field = 'mt-1 h-11 w-full rounded-xl border bg-transparent px-3 text-sm outline-none focus:border-[#0D3B2E]';
const button = 'h-11 rounded-full bg-[#0D3B2E] px-6 text-sm font-bold text-[#22C55E] hover:bg-[#1B4E3E] disabled:opacity-50';

const courierFields = [
    { key: 'name', label: 'Name', type: 'text' },
    { key: 'phone', label: 'Phone number', type: 'tel' },
    { key: 'email', label: 'Email (used to sign in)', type: 'email' },
    { key: 'password', label: 'Temporary password', type: 'password' },
] as const;

function EditCourier({ c, close }: { c: Courier; close: () => void }) {
    const form = useForm({ name: c.name, phone: c.phone ?? '', email: c.email ?? '', password: '' });

    const save = (e: FormEvent) => {
        e.preventDefault();
        form.patch(`/farmer/couriers/${c.id}`, { preserveScroll: true, onSuccess: close });
    };

    return (
        <form onSubmit={save} className="space-y-3 fl-panel p-3">
            <div className="grid gap-3 sm:grid-cols-2">
                {courierFields.map((f) => (
                    <label key={f.key} className="block text-sm font-medium">
                        {f.key === 'password' ? 'New password (leave blank to keep)' : f.label}
                        <input
                            type={f.type}
                            required={f.key !== 'password'}
                            autoComplete={f.key === 'password' ? 'new-password' : 'off'}
                            value={form.data[f.key]}
                            onChange={(e) => form.setData(f.key, f.key === 'phone' ? phoneDigits(e.target.value) : e.target.value)}
                            className={field}
                        />
                        {form.errors[f.key] && <span className="text-sm font-normal text-red-600">{form.errors[f.key]}</span>}
                    </label>
                ))}
            </div>
            <div className="flex gap-2">
                <button type="submit" disabled={form.processing} className={button}>
                    Save changes
                </button>
                <button type="button" onClick={close} className="h-11 rounded-full border px-6 text-sm font-semibold">
                    Cancel
                </button>
            </div>
        </form>
    );
}

export default function FarmerDelivery({ couriers }: { couriers: Courier[] }) {
    const courier = useForm({ name: '', phone: '', email: '', password: '' });
    const [editing, setEditing] = useState<number | null>(null);
    const error = (usePage().props.errors as Record<string, string>).courier;

    const toggle = async (c: Courier) => {
        if (c.deactivated || (await confirmAsk({ title: `Deactivate ${c.name}?`, message: 'You can no longer give them deliveries.', action: 'Deactivate', danger: true })))
            router.patch(`/farmer/couriers/${c.id}/toggle`, {}, { preserveScroll: true });
    };

    const addCourier = (e: FormEvent) => {
        e.preventDefault();
        courier.post('/farmer/couriers', { preserveScroll: true, onSuccess: () => courier.reset() });
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Delivery', href: '/farmer/delivery' }]}>
            <Head title="Delivery" />
            <div className="flex w-full flex-col gap-5">
                <PageHeader title="Delivery" subtitle="Your couriers and what they have delivered for you." />

                <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <form onSubmit={addCourier} className={`${card} lg:order-2`}>
                        <h2 className="text-lg font-bold">Add a courier</h2>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                            {courierFields.map((f) => (
                                <label key={f.key} className="block text-sm font-medium">
                                    {f.label}
                                    <input
                                        type={f.type}
                                        required
                                        autoComplete={f.key === 'password' ? 'new-password' : 'off'}
                                        value={courier.data[f.key]}
                                        onChange={(e) => courier.setData(f.key, f.key === 'phone' ? phoneDigits(e.target.value) : e.target.value)}
                                        className={field}
                                    />
                                    {courier.errors[f.key] && <span className="text-sm font-normal text-red-600">{courier.errors[f.key]}</span>}
                                </label>
                            ))}
                        </div>
                        <button type="submit" disabled={courier.processing} className={button}>
                            Add courier
                        </button>
                        {courier.recentlySuccessful && <span className="ml-3 text-sm text-green-700">Courier added.</span>}
                    </form>

                    <section className={card}>
                        <h2 className="text-lg font-bold">Couriers</h2>
                        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                        {couriers.length === 0 ? (
                            <p className="text-sm text-muted-foreground">You have not added a courier yet.</p>
                        ) : (
                            <ul className="divide-y">
                                {couriers.map((c) => (
                                    <li key={c.id} className="space-y-2 py-3 text-sm">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-semibold">{c.name}</span>
                                            {c.rating && (
                                                <span className="text-xs font-semibold text-amber-600 dark:text-amber-400" title={`${c.rating.count} buyer rating${c.rating.count > 1 ? 's' : ''}`}>
                                                    ★ {c.rating.avg} <span className="font-normal text-muted-foreground">({c.rating.count})</span>
                                                </span>
                                            )}
                                            {c.shared && <span className="rounded-full bg-[#E8F5EE] px-2 py-0.5 text-xs font-medium text-[#0D3B2E]">Shared</span>}
                                            {c.suspended && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">Suspended</span>}
                                            {c.deactivated && <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-medium text-neutral-700">Deactivated</span>}
                                        </div>
                                        <p className="break-words text-muted-foreground">{[c.phone, c.email].filter(Boolean).join(' · ')}</p>
                                        {!c.shared &&
                                            (editing === c.id ? (
                                                <EditCourier c={c} close={() => setEditing(null)} />
                                            ) : (
                                                <div className="flex gap-2">
                                                    <button type="button" onClick={() => setEditing(c.id)} className="rounded-full border px-4 py-1.5 text-xs font-bold">
                                                        Edit
                                                    </button>
                                                    <button type="button" onClick={() => toggle(c)} className={`rounded-full border px-4 py-1.5 text-xs font-bold ${c.deactivated ? '' : 'border-red-300 text-red-700'}`}>
                                                        {c.deactivated ? 'Reactivate' : 'Deactivate'}
                                                    </button>
                                                </div>
                                            ))}
                                        <details>
                                            <summary className="cursor-pointer font-medium text-[#0D3B2E] dark:text-[#22C55E]">
                                                Deliveries ({c.deliveries.length})
                                            </summary>
                                            {c.deliveries.length === 0 ? (
                                                <p className="mt-2 text-muted-foreground">No deliveries for you yet.</p>
                                            ) : (
                                                <ul className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                                                    {c.deliveries.map((d) => (
                                                        <li key={d.id} className="rounded-xl border p-3">
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <span className="font-mono font-bold">{d.number}</span>
                                                                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tones[d.status] ?? ''}`}>{d.status}</span>
                                                            </div>
                                                            <p className="text-muted-foreground">{[d.buyer, d.date].filter(Boolean).join(' · ')}</p>
                                                            {d.note && <p className="break-words">{d.note}</p>}
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </details>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
