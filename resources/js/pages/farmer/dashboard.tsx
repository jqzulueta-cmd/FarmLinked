import LocationMap from '@/components/location-map';
import PageHeader from '@/components/page-header';
import Star from '@/components/required-star';
import { StatCard, primaryButton } from '@/components/seller-ui';
import AppLayout from '@/layouts/app-layout';
import { ask } from '@/lib/ask';
import { fits } from '@/lib/limits';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowRight, Leaf, MapPin, Pencil, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';

const breadcrumbs = [{ title: 'Seller Dashboard', href: '/farmer' }];

type Product = {
    id: number;
    name: string;
    price: number;
    unit: string;
    stock: number;
    low: boolean;
    harvest_past: boolean;
    photo: string | null;
    status: string;
    posted: string;
};
type Waiting = { id: number; number: string; buyer: string | null; items: string; fulfillment: string; gross: number; placed: string };
type Props = {
    stats: { products: number; active: number; low: number; waiting: number; oldest: string | null };
    months: { label: string; net: number }[];
    waiting: Waiting[];
    recent: Product[];
    pickup: { address: string | null; note: string | null; lat: string | null; lng: string | null };
    deliveryRules: { min_kg: number; max_km: number };
};

const peso = (n: number) => '₱' + n.toLocaleString('en-PH', { maximumFractionDigits: 0 });

// only what needs the seller's attention gets a pill; a normal active product gets none
function flag(p: Product): { text: string; tone: string } | null {
    if (p.stock <= 0) return { text: 'Out of stock', tone: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300' };
    if (p.harvest_past) return { text: 'Harvest date passed', tone: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300' };
    if (p.low) return { text: 'Low stock', tone: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' };
    if (p.status !== 'active') return { text: p.status, tone: 'bg-muted text-muted-foreground' };
    return null;
}

export default function FarmerDashboard({ stats, months, waiting, recent, pickup: saved, deliveryRules }: Props) {
    const limits = useForm({ min_kg: String(deliveryRules.min_kg), max_km: String(deliveryRules.max_km) });
    const saveLimits = (e: FormEvent) => {
        e.preventDefault();
        limits.post('/farmer/delivery', { preserveScroll: true, onSuccess: () => setRulesOpen(false) });
    };
    const pickup = useForm({ pickup_address: saved.address ?? '', pickup_note: saved.note ?? '', pickup_lat: saved.lat, pickup_lng: saved.lng });
    const savePickup = (e: FormEvent) => {
        e.preventDefault();
        if (pickupMissing.length) return;
        pickup.post('/farmer/pickup', { preserveScroll: true, onSuccess: () => setEditing(false) });
    };
    // selling needs a pickup location; the server blocks new posts without it
    const canSell = Boolean(saved.address && saved.lat && saved.lng);
    const pickupMissing = [
        (!pickup.data.pickup_lat || !pickup.data.pickup_lng) && 'a pin on the map',
        !pickup.data.pickup_address.trim() && 'meet-up address',
    ].filter(Boolean) as string[];
    // opened already when "Add product" sent the seller back here
    const [editing, setEditing] = useState(
        () => !canSell && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('pickup') === 'required',
    );
    // every edit starts from what is saved, so a cancelled change does not come back
    const openEditor = () => {
        pickup.setData({ pickup_address: saved.address ?? '', pickup_note: saved.note ?? '', pickup_lat: saved.lat, pickup_lng: saved.lng });
        pickup.clearErrors();
        setEditing(true);
    };
    const goPin = () => {
        openEditor();
        document.getElementById('pickup-h')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    const [rulesOpen, setRulesOpen] = useState(false);

    const accept = (o: Waiting) => router.patch(`/farmer/orders/${o.id}/status`, {}, { preserveScroll: true });
    const reject = async (o: Waiting) => {
        const reason = await ask({
            title: `Reject ${o.number}?`,
            message: 'The buyer gets a full refund.',
            action: 'Reject and refund',
            danger: true,
            input: { label: 'Reason (the buyer will see this)', required: true },
        });
        if (reason) router.patch(`/farmer/orders/${o.id}/reject`, { reason }, { preserveScroll: true });
    };

    const thisMonth = months[months.length - 1]?.net ?? 0;
    const lastMonth = months[months.length - 2]?.net ?? 0;
    const change = lastMonth > 0 ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100) : null;
    const top = Math.max(...months.map((m) => m.net), 1);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Seller Dashboard" />
            <div className="flex w-full flex-col gap-5">
                <PageHeader
                    title="Your farm, at a glance"
                    subtitle={
                        stats.waiting > 0
                            ? `${stats.waiting} ${stats.waiting === 1 ? 'order needs' : 'orders need'} your answer.`
                            : 'No new orders waiting. Post your harvest so buyers can find it.'
                    }
                >
                    {canSell ? (
                        <Link href="/farmer/products/create" className={primaryButton}>
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            Add product
                        </Link>
                    ) : (
                        <button type="button" onClick={goPin} className={primaryButton}>
                            <MapPin className="h-4 w-4" aria-hidden="true" />
                            Set pickup location
                        </button>
                    )}
                </PageHeader>

                {!canSell && (
                    <p role="status" className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
                        Set your pickup location before you can sell. Pin your farm on the map and save it, then you can add products.
                    </p>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                    <StatCard
                        label="Orders waiting"
                        value={stats.waiting}
                        strong={stats.waiting > 0}
                        hint={stats.oldest ? `Oldest from ${stats.oldest}` : 'All answered'}
                        href="/farmer/orders"
                    />
                    <StatCard
                        label="Earned this month"
                        value={peso(thisMonth)}
                        hint={change === null ? 'After the 5% fee' : `${change >= 0 ? '+' : ''}${change}% vs last month`}
                        href="/farmer/earnings"
                    />
                    <StatCard
                        label="Active products"
                        value={`${stats.active} of ${stats.products}`}
                        hint={stats.low > 0 ? `${stats.low} low on stock` : 'Stock looks fine'}
                        href="/farmer/products"
                    />
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                    <section className="fl-panel dark:bg-card p-5" aria-labelledby="waiting-h">
                        <div className="mb-2 flex items-center justify-between">
                            <h2 id="waiting-h" className="text-lg font-bold text-[#0D3B2E] dark:text-white">
                                Needs your answer
                            </h2>
                            <Link
                                href="/farmer/orders"
                                className="inline-flex items-center gap-1 text-sm font-semibold text-[#0D3B2E] hover:underline dark:text-white"
                            >
                                All orders <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                        </div>
                        {waiting.length === 0 && (
                            <p className="text-muted-foreground py-8 text-center text-sm">You're all caught up. New orders show up here.</p>
                        )}
                        <ul className="divide-y">
                            {waiting.map((o) => (
                                <li key={o.id} className="flex flex-wrap items-center gap-3 py-3">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-bold text-[#0D3B2E] dark:text-white">
                                            {o.buyer ?? 'Buyer'} · {o.items}
                                        </p>
                                        <p className="text-muted-foreground text-xs">
                                            {o.number} · {o.fulfillment === 'delivery' ? 'Delivery' : 'Pickup'} · {peso(o.gross)} · {o.placed}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => accept(o)}
                                        className="h-9 rounded-full bg-[#0D3B2E] px-4 text-xs font-bold text-[#22C55E] hover:bg-[#0a2f25] dark:bg-[#22C55E] dark:text-[#052e16]"
                                    >
                                        Accept
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => reject(o)}
                                        className="h-9 rounded-full border px-4 text-xs font-bold text-[#0D3B2E] hover:bg-[#F1F6EA] dark:text-white dark:hover:bg-neutral-800"
                                    >
                                        Reject
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="fl-panel dark:bg-card p-5" aria-labelledby="earn-h">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 id="earn-h" className="text-lg font-bold text-[#0D3B2E] dark:text-white">
                                Earnings
                            </h2>
                            <span className="text-muted-foreground text-xs">Last 6 months, after fees</span>
                        </div>
                        {months.every((m) => m.net === 0) && (
                            <p className="text-muted-foreground text-center text-xs">No sales yet. Your earnings will show here.</p>
                        )}
                        <div className="flex h-36 items-end gap-2" role="img" aria-label={months.map((m) => `${m.label}: ${peso(m.net)}`).join('; ')}>
                            {months.map((m, i) => (
                                <div key={m.label} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1">
                                    <span className="pointer-events-none absolute -top-1 rounded bg-[#0D3B2E] px-1.5 py-0.5 text-[10px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
                                        {peso(m.net)}
                                    </span>
                                    <div
                                        className={`w-full max-w-10 rounded-t-md ${i === months.length - 1 ? 'bg-[#22C55E]' : 'bg-[#22C55E]/35'}`}
                                        style={{ height: `${Math.max((m.net / top) * 100, m.net > 0 ? 4 : 2)}%` }}
                                    />
                                    <span className="text-muted-foreground text-xs">{m.label}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>

                <section className="fl-panel dark:bg-card p-5" aria-labelledby="products-h">
                    <div className="mb-2 flex items-center justify-between">
                        <h2 id="products-h" className="text-lg font-bold text-[#0D3B2E] dark:text-white">
                            Your products
                        </h2>
                        <Link
                            href="/farmer/products"
                            className="inline-flex items-center gap-1 text-sm font-semibold text-[#0D3B2E] hover:underline dark:text-white"
                        >
                            See all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                    </div>
                    {recent.length === 0 && (
                        <div className="py-8 text-center">
                            <p className="text-muted-foreground text-sm">You have not posted anything yet.</p>
                            {canSell && (
                                <Link
                                    href="/farmer/products/create"
                                    className="mt-2 inline-block text-sm font-bold text-[#0D3B2E] underline dark:text-white"
                                >
                                    Post your first harvest
                                </Link>
                            )}
                        </div>
                    )}
                    <ul className="divide-y">
                        {recent.map((p) => {
                            const f = flag(p);
                            return (
                                <li key={p.id} className="flex items-center gap-3 py-2.5">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E8EEE4]">
                                        {p.photo ? (
                                            <img src={p.photo} alt="" className="h-full w-full object-cover" />
                                        ) : (
                                            <Leaf className="h-4 w-4 text-[#0D3B2E]/50" aria-hidden="true" />
                                        )}
                                    </div>
                                    <p className="min-w-0 flex-1 truncate text-sm font-bold text-[#0D3B2E] dark:text-white">{p.name}</p>
                                    <span className="text-muted-foreground hidden w-32 shrink-0 text-sm sm:block">
                                        ₱{p.price.toLocaleString()} / {p.unit}
                                    </span>
                                    <span className="text-muted-foreground hidden w-32 shrink-0 text-right text-sm sm:block">
                                        {p.stock.toLocaleString()} {p.unit} left
                                    </span>
                                    <span className="shrink-0 text-right sm:w-44">
                                        {f && (
                                            <span
                                                className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold first-letter:uppercase ${f.tone}`}
                                            >
                                                {f.text}
                                            </span>
                                        )}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </section>

                {/* farm settings: pickup point and delivery rules, kept here so "Set pickup location" still opens the editor in place */}
                <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-5 lg:grid-cols-2">
                    {/* pickup meet-up point: buyers who choose pickup see this at checkout */}
                    <section className="fl-panel dark:bg-card space-y-3 p-5" aria-labelledby="pickup-h">
                        <div className="flex items-center justify-between gap-3">
                            <h2 id="pickup-h" className="flex items-center gap-2 text-lg font-bold text-[#0D3B2E] dark:text-white">
                                <MapPin className="h-5 w-5" aria-hidden="true" /> Pickup location
                            </h2>
                            {!editing && (
                                <button
                                    type="button"
                                    onClick={openEditor}
                                    aria-label="Edit pickup location"
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-[#0D3B2E] transition hover:bg-[#F1F6EA] dark:text-white dark:hover:bg-neutral-800"
                                >
                                    <Pencil className="h-4 w-4" aria-hidden="true" />
                                </button>
                            )}
                        </div>

                        <p className="rounded-xl bg-[#22C55E]/60 px-3 py-2 text-xs font-semibold text-[#0D3B2E] dark:bg-[#22C55E]/15 dark:text-[#22C55E]">
                            {canSell ? 'Your farm is pinned.' : 'Required: pin your farm before selling.'}
                        </p>

                        {editing ? (
                            <form onSubmit={savePickup} className="space-y-3">
                                <p className="text-muted-foreground text-sm">
                                    Pin it on the map
                                    <Star />
                                </p>
                                <LocationMap
                                    onAddress={(a) => pickup.setData('pickup_address', a)}
                                    onPin={(lat, lng) => pickup.setData((d) => ({ ...d, pickup_lat: String(lat), pickup_lng: String(lng) }))}
                                    pins={saved.address ? [{ label: 'Your pickup point', address: saved.address }] : []}
                                />
                                <label htmlFor="pickup-address" className="block text-sm font-medium">
                                    Meet-up address
                                    <Star />
                                </label>
                                <textarea
                                    id="pickup-address"
                                    required
                                    value={pickup.data.pickup_address}
                                    onChange={(e) => pickup.setData('pickup_address', e.target.value)}
                                    rows={2}
                                    placeholder="Meet-up address (barangay, city, province)"
                                    className="w-full rounded-xl border bg-white p-3 text-sm text-neutral-900 outline-none focus:border-[#0D3B2E] dark:bg-neutral-800 dark:text-white"
                                />
                                <input
                                    value={pickup.data.pickup_note}
                                    onChange={(e) => pickup.setData('pickup_note', e.target.value)}
                                    maxLength={300}
                                    aria-label="Note for buyers (optional)"
                                    placeholder="Note for buyers (optional), e.g. Saturdays 8-11am, in front of the barangay hall"
                                    className="h-11 w-full rounded-xl border bg-white px-3 text-sm text-neutral-900 outline-none focus:border-[#0D3B2E] dark:bg-neutral-800 dark:text-white"
                                />
                                {Object.values(pickup.errors)[0] && <p className="text-sm text-red-600">{Object.values(pickup.errors)[0]}</p>}
                                {pickupMissing.length > 0 && (
                                    <p id="pickup-needed" className="text-muted-foreground text-xs">
                                        Still needed: {pickupMissing.join(', ')}.
                                    </p>
                                )}
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="submit"
                                        disabled={pickup.processing || pickupMissing.length > 0}
                                        aria-describedby={pickupMissing.length ? 'pickup-needed' : undefined}
                                        className="h-11 rounded-full bg-[#0D3B2E] px-6 text-sm font-bold text-[#22C55E] hover:bg-[#0a2f25] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {pickup.processing ? 'Saving…' : 'Save pickup location'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEditing(false)}
                                        className="h-11 rounded-full border px-6 text-sm font-bold text-[#0D3B2E] hover:bg-[#F1F6EA] dark:text-white dark:hover:bg-neutral-800"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <dl className="space-y-3 rounded-2xl bg-[#F1F6EA] p-4 dark:bg-neutral-800">
                                <div>
                                    <dt className="text-muted-foreground text-xs font-semibold uppercase">Address</dt>
                                    <dd className="text-sm font-bold break-words text-[#0D3B2E] dark:text-white">{saved.address || 'Not set yet'}</dd>
                                </div>
                                <div className="border-t pt-3">
                                    <dt className="text-muted-foreground text-xs font-semibold uppercase">Pickup schedule &amp; landmark</dt>
                                    <dd className="text-sm break-words text-[#0D3B2E] dark:text-white">{saved.note || 'Not set yet'}</dd>
                                </div>
                            </dl>
                        )}
                        {!editing && pickup.recentlySuccessful && <p className="text-sm text-green-700">Saved.</p>}

                        <p className="text-muted-foreground text-xs">
                            Where buyers meet you to collect their orders. Delivery distance is measured from this pin.
                        </p>
                    </section>

                    {/* delivery rules apply to every product this seller sells */}
                    <form id="delivery-rules" onSubmit={saveLimits} className="fl-panel dark:bg-card scroll-mt-24 space-y-3 p-5">
                        <div className="flex items-center justify-between gap-3">
                            <h2 className="text-lg font-bold text-[#0D3B2E] dark:text-white">Delivery rules</h2>
                            {!rulesOpen && (
                                <button
                                    type="button"
                                    onClick={() => setRulesOpen(true)}
                                    aria-label="Edit delivery rules"
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-[#0D3B2E] transition hover:bg-[#F1F6EA] dark:text-white dark:hover:bg-neutral-800"
                                >
                                    <Pencil className="h-4 w-4" aria-hidden="true" />
                                </button>
                            )}
                        </div>
                        {!rulesOpen ? (
                            <p className="text-muted-foreground text-sm">
                                Delivery needs at least <b className="text-[#0D3B2E] dark:text-white">{deliveryRules.min_kg} kg</b> for every{' '}
                                <b className="text-[#0D3B2E] dark:text-white">{deliveryRules.max_km} km</b> of distance.
                                {limits.recentlySuccessful && <span className="ml-2 text-green-700">Saved.</span>}
                            </p>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 gap-3">
                                    <label className="flex flex-col justify-end text-sm font-medium">
                                        Min. order (kg)
                                        <input
                                            type="number"
                                            min="0"
                                            max="10000"
                                            step="any"
                                            required
                                            value={limits.data.min_kg}
                                            onChange={(e) => fits(e.target.value, 10000) && limits.setData('min_kg', e.target.value)}
                                            className="mt-1 h-11 w-full rounded-xl border bg-transparent px-3 text-sm outline-none focus:border-[#0D3B2E]"
                                        />
                                    </label>
                                    <label className="flex flex-col justify-end text-sm font-medium">
                                        Per distance (km)
                                        <input
                                            type="number"
                                            min="1"
                                            max="2000"
                                            step="any"
                                            required
                                            value={limits.data.max_km}
                                            onChange={(e) => fits(e.target.value, 2000) && limits.setData('max_km', e.target.value)}
                                            className="mt-1 h-11 w-full rounded-xl border bg-transparent px-3 text-sm outline-none focus:border-[#0D3B2E]"
                                        />
                                    </label>
                                </div>
                                <p className="text-muted-foreground text-xs">
                                    Example: up to {Number(limits.data.max_km) || 0} km needs {Number(limits.data.min_kg) || 0} kg, up to{' '}
                                    {(Number(limits.data.max_km) || 0) * 2} km needs {(Number(limits.data.min_kg) || 0) * 2} kg.
                                </p>
                                {(limits.errors.min_kg || limits.errors.max_km) && (
                                    <p className="text-sm text-red-600">{limits.errors.min_kg ?? limits.errors.max_km}</p>
                                )}
                                <button
                                    type="submit"
                                    disabled={limits.processing}
                                    className="h-11 rounded-full bg-[#0D3B2E] px-6 text-sm font-bold text-[#22C55E] hover:bg-[#0a2f25] disabled:opacity-50"
                                >
                                    Save rules
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        limits.reset();
                                        limits.clearErrors();
                                        setRulesOpen(false);
                                    }}
                                    className="ml-2 h-11 rounded-full border px-6 text-sm font-bold text-[#0D3B2E] hover:bg-[#F1F6EA] dark:text-white dark:hover:bg-neutral-800"
                                >
                                    Cancel
                                </button>
                                <p className="text-muted-foreground text-xs">
                                    For all your products. No distance limit: farther buyers need more kilos, and you can still reject an order.
                                    Changes apply to new orders only.
                                </p>
                            </>
                        )}
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
