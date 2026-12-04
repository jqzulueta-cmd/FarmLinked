import { confirmAsk } from '@/lib/ask';
import PageHeader from '@/components/page-header';
import { useInitials } from '@/hooks/use-initials';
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

const button = 'h-11 rounded-full bg-[#0D3B2E] px-6 text-sm font-bold text-[#22C55E] hover:bg-[#1B4E3E] disabled:opacity-50';
const pill = 'rounded-full px-2 py-0.5 text-xs font-medium';

const courierFields = [
    { key: 'name', label: 'Full name', type: 'text' },
    { key: 'phone', label: 'Phone number', type: 'tel' },
    { key: 'email', label: 'Email (they sign in with this)', type: 'email' },
    { key: 'password', label: 'Password (give this to them)', type: 'password' },
] as const;

const steps = [
    ['Add a private courier', 'Create their login here. No approval needed.'],
    ['Pick them when you ship', 'On the Orders page, choose the courier as you mark an order shipped.'],
    ['They deliver', 'They sign in, see your delivery, and mark it delivered or failed.'],
];

/* One form for adding (c = null) and editing your own courier. */
function CourierDialog({ c, close }: { c: Courier | null; close: () => void }) {
    const form = useForm({ name: c?.name ?? '', phone: c?.phone ?? '', email: c?.email ?? '', password: '' });

    const save = (e: FormEvent) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: close };
        if (c) form.patch(`/farmer/couriers/${c.id}`, opts);
        else form.post('/farmer/couriers', opts);
    };

    return (
        // tapping the dark area around the form also closes it
        <dialog
            ref={(d) => {
                if (d && !d.open) d.showModal();
            }}
            onClose={close}
            onClick={(e) => e.target === e.currentTarget && close()}
            aria-label={c ? `Edit ${c.name}` : 'Add a courier'}
            className="fl-panel m-auto w-[min(92vw,28rem)] p-0 backdrop:bg-black/60"
        >
            <form onSubmit={save} className="space-y-4 p-5">
                <div>
                    <h2 className="text-lg font-bold">{c ? `Edit ${c.name}` : 'Add a courier'}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {c
                            ? 'Leave the password blank to keep the current one.'
                            : "This makes a new FarmLinked login for your courier. They don't need an account. Use an email that isn't on FarmLinked yet."}
                    </p>
                </div>
                {courierFields.map((f) => (
                    <label key={f.key} className="block text-sm font-medium">
                        {c && f.key === 'password' ? 'New password (optional)' : f.label}
                        <input
                            type={f.type}
                            required={!c || f.key !== 'password'}
                            autoComplete={f.key === 'password' ? 'new-password' : 'off'}
                            value={form.data[f.key]}
                            onChange={(e) => form.setData(f.key, f.key === 'phone' ? phoneDigits(e.target.value) : e.target.value)}
                            className="fl-input mt-1"
                        />
                        {form.errors[f.key] && <span className="text-sm font-normal text-red-600">{form.errors[f.key]}</span>}
                    </label>
                ))}
                <div className="flex justify-end gap-2 pt-1">
                    <button type="button" onClick={close} className="h-11 rounded-full border px-6 text-sm font-semibold">
                        Cancel
                    </button>
                    <button type="submit" disabled={form.processing} className={button}>
                        {c ? 'Save changes' : 'Add courier'}
                    </button>
                </div>
            </form>
        </dialog>
    );
}

function CourierCard({ c, edit, toggle }: { c: Courier; edit: () => void; toggle: () => void }) {
    const initials = useInitials();
    const count = (s: string) => c.deliveries.filter((d) => d.status === s).length;

    return (
        <li className={`fl-panel flex flex-col gap-3 p-4 text-sm ${c.deactivated ? 'opacity-60' : ''}`}>
            <div className="flex items-start gap-3">
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E8F5EE] font-bold text-[#0D3B2E]">
                    {initials(c.name)}
                </span>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{c.name}</span>
                        {c.suspended && <span className={`${pill} bg-red-100 text-red-800`}>Suspended</span>}
                        {c.deactivated && <span className={`${pill} bg-neutral-200 text-neutral-700`}>Deactivated</span>}
                    </div>
                    <p className="break-words text-muted-foreground">{[c.phone, c.email].filter(Boolean).join(' · ')}</p>
                </div>
                {c.rating && (
                    <span className="shrink-0 text-xs font-semibold text-amber-600 dark:text-amber-400" title={`${c.rating.count} buyer rating${c.rating.count > 1 ? 's' : ''}`}>
                        ★ {c.rating.avg} <span className="font-normal text-muted-foreground">({c.rating.count})</span>
                    </span>
                )}
            </div>

            <div className="flex gap-4 text-muted-foreground">
                <span>
                    <b className="text-foreground">{count('Delivered')}</b> delivered
                </span>
                <span>
                    <b className="text-foreground">{count('On the way')}</b> on the way
                </span>
            </div>

            {!c.shared && (
                <div className="flex gap-2">
                    <button type="button" onClick={edit} className="rounded-full border px-4 py-1.5 text-xs font-bold">
                        Edit
                    </button>
                    <button type="button" onClick={toggle} className={`rounded-full border px-4 py-1.5 text-xs font-bold ${c.deactivated ? '' : 'border-red-300 text-red-700'}`}>
                        {c.deactivated ? 'Reactivate' : 'Deactivate'}
                    </button>
                </div>
            )}

            <details className="border-t pt-3">
                <summary className="cursor-pointer font-medium text-[#0D3B2E] dark:text-[#22C55E]">Delivery history ({c.deliveries.length})</summary>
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
    );
}

export default function FarmerDelivery({ couriers }: { couriers: Courier[] }) {
    const [dialog, setDialog] = useState<Courier | 'new' | null>(null);
    const error = (usePage().props.errors as Record<string, string>).courier;
    const mine = couriers.filter((c) => !c.shared);
    const shared = couriers.filter((c) => c.shared);

    const toggle = async (c: Courier) => {
        if (c.deactivated || (await confirmAsk({ title: `Deactivate ${c.name}?`, message: 'You can no longer give them deliveries.', action: 'Deactivate', danger: true })))
            router.patch(`/farmer/couriers/${c.id}/toggle`, {}, { preserveScroll: true });
    };

    const list = (cs: Courier[]) => (
        <ul className="grid gap-4 md:grid-cols-2">
            {cs.map((c) => (
                <CourierCard key={c.id} c={c} edit={() => setDialog(c)} toggle={() => toggle(c)} />
            ))}
        </ul>
    );

    return (
        <AppLayout breadcrumbs={[{ title: 'Delivery', href: '/farmer/delivery' }]}>
            <Head title="Delivery" />
            <div className="flex w-full flex-col gap-6">
                <PageHeader title="Delivery" subtitle="The people who bring your orders to buyers.">
                    <button type="button" onClick={() => setDialog('new')} className={button}>
                        + Add courier
                    </button>
                </PageHeader>

                <ol className="grid gap-3 sm:grid-cols-3">
                    {steps.map(([title, text], i) => (
                        <li key={title} className="fl-panel flex gap-3 p-4 text-sm">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#22C55E] text-xs font-bold text-[#052e16]">{i + 1}</span>
                            <div>
                                <p className="font-semibold">{title}</p>
                                <p className="text-muted-foreground">{text}</p>
                            </div>
                        </li>
                    ))}
                </ol>

                {error && (
                    <p role="alert" className="text-sm text-red-600">
                        {error}
                    </p>
                )}

                <section className="space-y-3">
                    <div>
                        <h2 className="text-lg font-bold">Private couriers</h2>
                        <p className="text-sm text-muted-foreground">People you added. Only you can give them deliveries, and you can edit them.</p>
                    </div>
                    {mine.length ? (
                        list(mine)
                    ) : (
                        <div className="fl-panel flex flex-col items-center gap-3 p-8 text-center text-sm">
                            <p className="text-muted-foreground">You have not added a courier yet.</p>
                            <button type="button" onClick={() => setDialog('new')} className={button}>
                                + Add your first courier
                            </button>
                        </div>
                    )}
                </section>

                {shared.length > 0 && (
                    <section className="space-y-3">
                        <div>
                            <h2 className="text-lg font-bold">Shared couriers</h2>
                            <p className="text-sm text-muted-foreground">They applied and an admin approved them. Any seller can give them deliveries, but only FarmLinked can change their details.</p>
                        </div>
                        {list(shared)}
                    </section>
                )}
            </div>

            {dialog && <CourierDialog key={dialog === 'new' ? 'new' : dialog.id} c={dialog === 'new' ? null : dialog} close={() => setDialog(null)} />}
        </AppLayout>
    );
}
