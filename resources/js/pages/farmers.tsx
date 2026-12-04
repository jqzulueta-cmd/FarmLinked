import PageHeader from '@/components/page-header';
import { Reveal } from '@/components/reveal';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Archive, ArrowRight, MapPin, MapPinOff, MessageCircle, Search, Star } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs = [{ title: 'Farmers', href: '/farmers' }];

type Farmer = {
    id: number;
    name: string;
    photo?: string | null;
    place: string;
    crops: string[];
    products: number;
    rating: number | null;
    reviews: number;
    top_seller: boolean;
    following: boolean;
};

// The list now comes from Laravel (FarmersController), not from an empty array
export default function Farmers({ farmers }: { farmers: Farmer[] }) {
    const admin = (usePage().props as { auth?: { user?: { role?: string } } }).auth?.user?.role === 'admin'; // admins do not follow farmers
    const [q, setQ] = useState('');
    const [followed, setFollowed] = useState(false);
    const found = farmers.filter((f) => (f.name + f.place + f.crops.join(' ')).toLowerCase().includes(q.toLowerCase()));
    const list = found.filter((f) => f.following === followed);
    const tabs = [
        { value: false, label: 'Not followed' },
        { value: true, label: 'Followed' },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Farmers" />
            <div className="flex flex-col gap-5">
                <PageHeader title="Farmers" subtitle="Find local farmers and what they grow." />

                <div className="fl-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <label className="relative block w-full sm:max-w-sm">
                        <Search
                            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                            aria-hidden="true"
                        />
                        <input
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Search name, place or crop"
                            aria-label="Search name, place or crop"
                            className="fl-input !pl-9"
                        />
                    </label>
                    <div className="flex gap-2">
                        {tabs.map((t) => (
                            <button
                                key={t.label}
                                type="button"
                                aria-pressed={followed === t.value}
                                onClick={() => setFollowed(t.value)}
                                className="fl-chip flex-1"
                            >
                                {t.label} ({found.filter((f) => f.following === t.value).length})
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {list.map((f, i) => {
                        const Pin = f.place === 'Location not shared' ? MapPinOff : MapPin;

                        return (
                            <Reveal key={f.id} delay={(i % 3) * 80} className="fl-card fl-panel flex flex-col gap-4 p-5">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#22C55E] text-lg font-bold text-[#0D3B2E]">
                                        {f.photo ? (
                                            <img src={f.photo} alt="" className="h-full w-full object-cover" />
                                        ) : (
                                            f.name.charAt(0).toUpperCase()
                                        )}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <h3 className="truncate text-lg font-bold text-[#0D3B2E] dark:text-white">{f.name}</h3>
                                        <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
                                            <Pin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                            <span className="truncate">{f.place}</span>
                                        </p>
                                    </div>
                                    {f.top_seller && (
                                        <span className="shrink-0 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-neutral-900">
                                            Top seller
                                        </span>
                                    )}
                                </div>

                                <dl className="grid grid-cols-3 rounded-xl bg-[#F3FCF4] py-2 text-center dark:bg-white/5">
                                    {[
                                        ['Products', f.products],
                                        ['Rating', f.rating ?? '—'],
                                        ['Reviews', f.reviews],
                                    ].map(([label, value]) => (
                                        <div key={label} className="flex flex-col-reverse">
                                            <dt className="text-muted-foreground text-xs">{label}</dt>
                                            <dd className="flex items-center justify-center gap-1 font-bold">
                                                {label === 'Rating' && f.rating !== null && (
                                                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                                                )}
                                                {value}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>

                                {f.crops.length > 0 ? (
                                    <div className="flex flex-wrap gap-1.5">
                                        {f.crops.map((c) => (
                                            <span key={c} className="rounded-full bg-[#E7F4E9] px-3 py-1 text-xs font-medium text-[#0D3B2E]">
                                                {c}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-muted-foreground flex items-center gap-2 text-sm">
                                        <Archive className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        No products posted yet.
                                    </p>
                                )}

                                {/* mt-auto keeps the footers of side-by-side cards on one line */}
                                <div className="mt-auto flex gap-2">
                                    {!admin && (
                                        <button
                                            onClick={() => router.post(`/farmers/${f.id}/follow`, {}, { preserveScroll: true })}
                                            className="fl-chip !h-10"
                                        >
                                            {f.following ? 'Following' : 'Follow'}
                                        </button>
                                    )}
                                    <Link
                                        href={`/messages?with=${f.id}`}
                                        aria-label={`Message ${f.name}`}
                                        title="Message"
                                        className="fl-chip !h-10 !w-10 !px-0"
                                    >
                                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                                    </Link>
                                    <Link
                                        href={`/dashboard?q=${encodeURIComponent(f.name)}`}
                                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0D3B2E] px-4 text-sm font-bold whitespace-nowrap text-white hover:bg-[#1B4E3E]"
                                    >
                                        View products
                                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                    </Link>
                                </div>
                            </Reveal>
                        );
                    })}

                    {list.length === 0 && (
                        <p className="fl-panel text-muted-foreground col-span-full p-8 text-center text-sm">
                            {q
                                ? 'No farmers match your search.'
                                : farmers.length === 0
                                  ? 'No farmers yet.'
                                  : followed
                                    ? 'You are not following any farmer yet.'
                                    : 'You are following every farmer.'}
                        </p>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
