import LocationMap from '@/components/location-map';
import PageHeader from '@/components/page-header';
import Star from '@/components/required-star';
import { StatCard, primaryButton } from '@/components/seller-ui';
import AppLayout from '@/layouts/app-layout';
import { fits } from '@/lib/limits';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, CalendarDays, ClipboardList, Leaf, MapPin, Pencil, Plus, Wallet } from 'lucide-react';
import { useState, type FormEvent } from 'react';

const breadcrumbs = [{ title: 'Seller Dashboard', href: '/farmer' }];

type Product = { id: number; name: string; price: number; unit: string; stock: number; photo: string | null; status: string; posted: string };
type Props = {
    stats: { products: number; active: number; stock: number };
    recent: Product[];
    pickup: { address: string | null; note: string | null; lat: string | null; lng: string | null };
    deliveryRules: { min_kg: number; max_km: number };
};

export default function FarmerDashboard({ stats, recent, pickup: saved, deliveryRules }: Props) {
    const limits = useForm({ min_kg: String(deliveryRules.min_kg), max_km: String(deliveryRules.max_km) });
    const saveLimits = (e: FormEvent) => {
        e.preventDefault();
        limits.post('/farmer/delivery', { preserveScroll: true });
    };
    const pickup = useForm({ pickup_address: saved.address ?? '', pickup_note: saved.note ?? '', pickup_lat: saved.lat, pickup_lng: saved.lng });
    const savePickup = (e: FormEvent) => {
        e.preventDefault();
        if (pickupMissing.length) return;
        pickup.post('/farmer/pickup', { preserveScroll: true, onSuccess: () => setEditing(false) });
    };
    // selling needs a pickup location; the server blocks new posts without it
    const canSell = Boolean(saved.address && saved.lat && saved.lng);
    const pickupMissing = [(!pickup.data.pickup_lat || !pickup.data.pickup_lng) && 'a pin on the map', !pickup.data.pickup_address.trim() && 'meet-up address'].filter(Boolean) as string[];
    // opened already when "Add product" sent the seller back here
    const [editing, setEditing] = useState(() => !canSell && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('pickup') === 'required');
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

    const cards = [
        { label: 'Total products', value: stats.products, dark: true },
        { label: 'Active posts', value: stats.active, dark: false },
        { label: 'Total stock', value: stats.stock.toLocaleString(), dark: false },
    ];

    const shortcuts = [
        { title: 'Incoming Orders', text: 'Confirm or decline pre-orders', href: '/farmer/orders', icon: ClipboardList },
        { title: 'Harvest Schedule', text: 'Dates of your posted harvests', href: '/farmer/harvests', icon: CalendarDays },
        { title: 'Sales & Earnings', text: 'Completed sales and totals', href: '/farmer/earnings', icon: Wallet },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Seller Dashboard" />
            <div className="flex w-full flex-col gap-5">
                <PageHeader title="Your farm, at a glance" subtitle="Post your harvest so buyers can see it on the Home feed.">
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

                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                    {cards.map((c) => (
                        <StatCard key={c.label} label={c.label} value={c.value} strong={c.dark} href="/farmer/products" />
                    ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
                    {shortcuts.map((s) => (
                        <Link key={s.title} href={s.href} className="fl-panel group flex items-center gap-3 p-4 hover:border-[#0D3B2E]/40">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E7F4E9] text-[#0D3B2E]">
                                <s.icon className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block font-bold">{s.title}</span>
                                <span className="block text-xs text-muted-foreground">{s.text}</span>
                            </span>
                            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </Link>
                    ))}
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <div className="flex flex-col gap-5 lg:order-2">
                        {/* pickup meet-up point: buyers who choose pickup see this at checkout */}
                        <section className="space-y-3 fl-panel p-5 dark:bg-card" aria-labelledby="pickup-h">
                            <div className="flex items-center justify-between gap-3">
                                <h2 id="pickup-h" className="flex items-center gap-2 text-lg font-bold text-[#0D3B2E] dark:text-white">
                                    <MapPin className="h-5 w-5" aria-hidden="true" /> Pickup location
                                </h2>
                                {!editing && (
                                    <button type="button" onClick={openEditor} aria-label="Edit pickup location" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-[#0D3B2E] transition hover:bg-[#F1F6EA] dark:text-white dark:hover:bg-neutral-800">
                                        <Pencil className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                )}
                            </div>

                            <p className="rounded-xl bg-[#22C55E]/60 px-3 py-2 text-xs font-semibold text-[#0D3B2E] dark:bg-[#22C55E]/15 dark:text-[#22C55E]">
                                {canSell ? 'Your farm is pinned.' : 'Required: pin your farm before selling.'}
                            </p>

                            {editing ? (
                                <form onSubmit={savePickup} className="space-y-3">
                                    <p className="text-sm text-muted-foreground">
                                        Pin it on the map
                                        <Star />
                                    </p>
                                    <LocationMap
                                        onAddress={(a) => pickup.setData('pickup_address', a)}
                                        onPin={(lat, lng) => pickup.setData((d) => ({ ...d, pickup_lat: String(lat), pickup_lng: String(lng) }))}
                                        pins={saved.address ? [{ label: 'Your pickup point', address: saved.address }] : []} />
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
                                        <p id="pickup-needed" className="text-xs text-muted-foreground">
                                            Still needed: {pickupMissing.join(', ')}.
                                        </p>
                                    )}
                                    <div className="flex flex-wrap gap-2">
                                        <button type="submit" disabled={pickup.processing || pickupMissing.length > 0} aria-describedby={pickupMissing.length ? 'pickup-needed' : undefined} className="h-11 rounded-full bg-[#0D3B2E] px-6 text-sm font-bold text-[#22C55E] hover:bg-[#0a2f25] disabled:cursor-not-allowed disabled:opacity-50">
                                            {pickup.processing ? 'Saving…' : 'Save pickup location'}
                                        </button>
                                        <button type="button" onClick={() => setEditing(false)} className="h-11 rounded-full border px-6 text-sm font-bold text-[#0D3B2E] hover:bg-[#F1F6EA] dark:text-white dark:hover:bg-neutral-800">
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <dl className="space-y-3 rounded-2xl bg-[#F1F6EA] p-4 dark:bg-neutral-800">
                                    <div>
                                        <dt className="text-xs font-semibold text-muted-foreground uppercase">Address</dt>
                                        <dd className="text-sm font-bold break-words text-[#0D3B2E] dark:text-white">{saved.address || 'Not set yet'}</dd>
                                    </div>
                                    <div className="border-t pt-3">
                                        <dt className="text-xs font-semibold text-muted-foreground uppercase">Pickup schedule &amp; landmark</dt>
                                        <dd className="text-sm break-words text-[#0D3B2E] dark:text-white">{saved.note || 'Not set yet'}</dd>
                                    </div>
                                </dl>
                            )}
                            {!editing && pickup.recentlySuccessful && <p className="text-sm text-green-700">Saved.</p>}

                            <p className="text-xs text-muted-foreground">
                                Where buyers meet you to collect their orders. Delivery distance is measured from this pin.
                            </p>
                        </section>

                        {/* delivery rules apply to every product this seller sells */}
                        <form id="delivery-rules" onSubmit={saveLimits} className="scroll-mt-24 space-y-3 fl-panel p-5 dark:bg-card">
                            <h2 className="text-lg font-bold text-[#0D3B2E] dark:text-white">Delivery rules</h2>
                            <div className="grid grid-cols-2 gap-3">
                                <label className="flex flex-col justify-end text-sm font-medium">
                                    Min. order (kg)
                                    <input type="number" min="0" max="10000" step="any" required value={limits.data.min_kg} onChange={(e) => fits(e.target.value, 10000) && limits.setData('min_kg', e.target.value)} className="mt-1 h-11 w-full rounded-xl border bg-transparent px-3 text-sm outline-none focus:border-[#0D3B2E]" />
                                </label>
                                <label className="flex flex-col justify-end text-sm font-medium">
                                    Per distance (km)
                                    <input type="number" min="1" max="2000" step="any" required value={limits.data.max_km} onChange={(e) => fits(e.target.value, 2000) && limits.setData('max_km', e.target.value)} className="mt-1 h-11 w-full rounded-xl border bg-transparent px-3 text-sm outline-none focus:border-[#0D3B2E]" />
                                </label>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Example: up to {Number(limits.data.max_km) || 0} km needs {Number(limits.data.min_kg) || 0} kg, up to {(Number(limits.data.max_km) || 0) * 2} km needs {(Number(limits.data.min_kg) || 0) * 2} kg.
                            </p>
                            {(limits.errors.min_kg || limits.errors.max_km) && <p className="text-sm text-red-600">{limits.errors.min_kg ?? limits.errors.max_km}</p>}
                            <button type="submit" disabled={limits.processing} className="h-11 rounded-full bg-[#0D3B2E] px-6 text-sm font-bold text-[#22C55E] hover:bg-[#0a2f25] disabled:opacity-50">
                                Save rules
                            </button>
                            {limits.recentlySuccessful && <span className="ml-3 text-sm text-green-700">Saved.</span>}
                            <p className="text-xs text-muted-foreground">For all your products. No distance limit: farther buyers need more kilos, and you can still reject an order. Changes apply to new orders only.</p>
                        </form>
                    </div>

                    {/* recent products */}
                    <div className="flex flex-col fl-panel p-5 dark:bg-card">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-lg font-bold text-[#0D3B2E] dark:text-white">Recent products</h2>
                            <Link href="/farmer/products" className="inline-flex items-center gap-1 text-sm font-semibold text-[#0D3B2E] hover:underline dark:text-white">
                                See all <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>

                        {recent.length === 0 && (
                            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
                                <p className="text-sm text-muted-foreground">You have not posted anything yet.</p>
                                {canSell && (
                                    <Link href="/farmer/products/create" className="mt-3 text-sm font-bold text-[#0D3B2E] underline dark:text-white">
                                        Post your first harvest
                                    </Link>
                                )}
                            </div>
                        )}

                        <div className="divide-y">
                            {recent.map((p) => (
                                <div key={p.id} className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0">
                                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#E8EEE4]">
                                        {p.photo ? <img src={p.photo} alt={p.name} className="h-full w-full object-cover" /> : <Leaf className="h-5 w-5 text-[#0D3B2E]/50" />}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-bold text-[#0D3B2E] dark:text-white">{p.name}</p>
                                        <p className="text-sm text-muted-foreground">
                                            ₱{p.price.toLocaleString()} / {p.unit} · {p.posted}
                                        </p>
                                    </div>
                                    <span
                                        className={`hidden rounded-full px-3 py-1 text-xs font-semibold sm:inline-block ${
                                            p.stock > 0 ? 'bg-[#22C55E]/60 text-[#0D3B2E]' : 'bg-red-50 text-red-700'
                                        }`}
                                    >
                                        {p.stock > 0 ? `${p.stock.toLocaleString()} ${p.unit} left` : 'Out of stock'}
                                    </span>
                                    <span
                                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                                            p.status === 'active' ? 'bg-[#0D3B2E] text-[#22C55E]' : 'bg-muted text-muted-foreground'
                                        }`}
                                    >
                                        {p.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}