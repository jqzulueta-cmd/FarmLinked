import LocationMap from '@/components/location-map';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, Boxes, CalendarDays, CheckCircle2, ClipboardList, Leaf, MapPin, Package, Plus, Wallet } from 'lucide-react';
import type { FormEvent } from 'react';

const breadcrumbs = [{ title: 'Seller Dashboard', href: '/farmer' }];

type Product = { id: number; name: string; price: number; unit: string; stock: number; photo: string | null; status: string; posted: string };
type Props = {
    stats: { products: number; active: number; stock: number };
    recent: Product[];
    pickup: { address: string | null; note: string | null; lat: string | null; lng: string | null };
};

export default function FarmerDashboard({ stats, recent, pickup: saved }: Props) {
    const pickup = useForm({ pickup_address: saved.address ?? '', pickup_note: saved.note ?? '', pickup_lat: saved.lat, pickup_lng: saved.lng });
    const savePickup = (e: FormEvent) => {
        e.preventDefault();
        pickup.post('/farmer/pickup', { preserveScroll: true });
    };

    const cards = [
        { label: 'Total products', value: stats.products, icon: Package, dark: true },
        { label: 'Active posts', value: stats.active, icon: CheckCircle2, dark: false },
        { label: 'Total stock', value: stats.stock.toLocaleString(), icon: Boxes, dark: false },
    ];

    const shortcuts = [
        { title: 'Incoming Orders', text: 'Confirm or decline pre-orders', href: '/farmer/orders', icon: ClipboardList },
        { title: 'Harvest Schedule', text: 'Dates of your posted harvests', href: '/farmer/harvests', icon: CalendarDays },
        { title: 'Sales & Earnings', text: 'Completed sales and totals', href: '/farmer/earnings', icon: Wallet },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Seller Dashboard" />
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
                {/* header */}
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-[#0D3B2E] md:text-4xl dark:text-white">Your farm, at a glance</h1>
                        <p className="mt-1 text-muted-foreground">Post your harvest so buyers can see it on the Home feed.</p>
                    </div>
                    <Link
                        href="/farmer/products/create"
                        className="inline-flex items-center gap-2 rounded-full bg-[#0D3B2E] px-6 py-3 text-sm font-bold text-[#D4F34A] transition hover:bg-[#0a2f25]"
                    >
                        <Plus className="h-4 w-4" />
                        Add product
                    </Link>
                </div>

                {/* stats */}
                <div className="grid gap-4 md:grid-cols-3">
                    {cards.map((c) => (
                        <Link
                            key={c.label}
                            href="/farmer/products"
                            className={`flex items-center justify-between rounded-3xl p-6 transition hover:shadow-md ${
                                c.dark ? 'bg-[#0D3B2E] text-white' : 'border bg-[#F1F6EA] text-[#0D3B2E] dark:bg-card dark:text-white'
                            }`}
                        >
                            <div>
                                <p className={`text-sm font-medium ${c.dark ? 'text-white/70' : 'text-[#0D3B2E]/70 dark:text-white/70'}`}>{c.label}</p>
                                <p className="mt-1 text-4xl font-bold tracking-tight">{c.value}</p>
                            </div>
                            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D4F34A] text-[#0D3B2E]">
                                <c.icon className="h-5 w-5" />
                            </span>
                        </Link>
                    ))}
                </div>

                {/* shortcuts */}
                <div className="grid gap-4 md:grid-cols-3">
                    {shortcuts.map((s) => (
                        <Link
                            key={s.title}
                            href={s.href}
                            className="group flex items-center gap-4 rounded-3xl border bg-white p-5 transition hover:border-[#0D3B2E]/40 hover:shadow-sm dark:bg-card"
                        >
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#D4F34A] text-[#0D3B2E]">
                                <s.icon className="h-5 w-5" />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block font-bold text-[#0D3B2E] dark:text-white">{s.title}</span>
                                <span className="block truncate text-sm text-muted-foreground">{s.text}</span>
                            </span>
                            <ArrowRight className="h-4 w-4 text-[#0D3B2E] transition group-hover:translate-x-1 dark:text-white" />
                        </Link>
                    ))}
                </div>

                {/* pickup meet-up point: buyers who choose pickup see this at checkout */}
                <form onSubmit={savePickup} className="space-y-3 rounded-3xl border bg-white p-6 dark:bg-card">
                    <div>
                        <h2 className="flex items-center gap-2 text-lg font-bold text-[#0D3B2E] dark:text-white">
                            <MapPin className="h-5 w-5" aria-hidden="true" /> Pickup location
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Where buyers meet you to collect their orders. Pin it on the map: delivery is only offered to buyers within the admin's distance limit
                            of this pin. {saved.lat ? 'Your farm is pinned.' : 'Not pinned yet, so buyers can only pick up.'}
                        </p>
                    </div>
                    <LocationMap
                        onAddress={(a) => pickup.setData('pickup_address', a)}
                        onPin={(lat, lng) => pickup.setData((d) => ({ ...d, pickup_lat: String(lat), pickup_lng: String(lng) }))}
                        pins={saved.address ? [{ label: 'Your pickup point', address: saved.address }] : []} />
                    <textarea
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
                        placeholder="Note for buyers, e.g. Saturdays 8-11am, in front of the barangay hall"
                        className="h-11 w-full rounded-xl border bg-white px-3 text-sm text-neutral-900 outline-none focus:border-[#0D3B2E] dark:bg-neutral-800 dark:text-white"
                    />
                    {(pickup.errors.pickup_address || pickup.errors.pickup_note) && <p className="text-sm text-red-600">{pickup.errors.pickup_address ?? pickup.errors.pickup_note}</p>}
                    <button type="submit" disabled={pickup.processing} className="h-11 rounded-full bg-[#0D3B2E] px-6 text-sm font-bold text-[#D4F34A] hover:bg-[#0a2f25] disabled:opacity-50">
                        {pickup.processing ? 'Saving…' : 'Save pickup location'}
                    </button>
                    {pickup.recentlySuccessful && <span className="ml-3 text-sm text-green-700">Saved.</span>}
                </form>

                {/* recent products */}
                <div className="rounded-3xl border bg-white p-6 dark:bg-card">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-bold text-[#0D3B2E] dark:text-white">Recent products</h2>
                        <Link href="/farmer/products" className="inline-flex items-center gap-1 text-sm font-semibold text-[#0D3B2E] hover:underline dark:text-white">
                            See all <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    {recent.length === 0 && (
                        <div className="py-10 text-center">
                            <p className="text-sm text-muted-foreground">You have not posted anything yet.</p>
                            <Link href="/farmer/products/create" className="mt-3 inline-block text-sm font-bold text-[#0D3B2E] underline dark:text-white">
                                Post your first harvest
                            </Link>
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
                                        p.stock > 0 ? 'bg-[#D4F34A]/60 text-[#0D3B2E]' : 'bg-red-50 text-red-700'
                                    }`}
                                >
                                    {p.stock > 0 ? `${p.stock.toLocaleString()} ${p.unit} left` : 'Out of stock'}
                                </span>
                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                                        p.status === 'active' ? 'bg-[#0D3B2E] text-[#D4F34A]' : 'bg-muted text-muted-foreground'
                                    }`}
                                >
                                    {p.status}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}