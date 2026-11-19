// Replace everything in: resources/js/pages/farmers.tsx
import { Reveal } from '@/components/reveal';
import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Stars } from '@/components/stars';
import { Head, Link, router } from '@inertiajs/react';
import { MessageCircle } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs = [{ title: 'Farmers', href: '/farmers' }];

type Farmer = { id: number; name: string; place: string; crops: string[]; products: number; rating: number | null; reviews: number; top_seller: boolean; following: boolean };

// The list now comes from Laravel (FarmersController), not from an empty array
export default function Farmers({ farmers }: { farmers: Farmer[] }) {
    const [q, setQ] = useState('');
    const list = farmers.filter((f) => (f.name + f.place + f.crops.join(' ')).toLowerCase().includes(q.toLowerCase()));

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Farmers" />
            <div className="flex flex-col gap-5">
                <PageHeader title="Farmers" subtitle="Find local farmers and what they grow.">
                    <input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Search name, place or crop"
                        className="h-10 w-full rounded-full border bg-white px-4 text-sm outline-none focus:border-[#0D3B2E] sm:w-72 dark:bg-neutral-900"
                    />
                </PageHeader>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {list.map((f, i) => (
                        <Reveal key={f.id} delay={(i % 3) * 80} className="fl-card flex gap-4 rounded-2xl border bg-white p-5 shadow-[0_8px_30px_-4px_rgba(13,59,46,0.06)] dark:bg-neutral-900">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#D4F34A] text-lg font-bold text-[#0D3B2E]">
                                {f.name.charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                                <h3 className="truncate font-bold text-[#0D3B2E] dark:text-white">{f.name}</h3>
                                <p className="text-sm text-muted-foreground">{f.place}</p>
                                {f.rating !== null && (
                                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <Stars value={f.rating} /> {f.rating} ({f.reviews})
                                        {f.top_seller && <span className="rounded-full bg-amber-400 px-2 py-0.5 font-bold text-neutral-900">Top seller</span>}
                                    </p>
                                )}

                                {f.crops.length > 0 ? (
                                    <div className="mt-3 flex flex-wrap gap-1.5">
                                        {f.crops.map((c) => (
                                            <span key={c} className="rounded-full bg-[#E8F5EE] px-3 py-1 text-xs font-medium text-[#0D3B2E]">
                                                {c}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="mt-3 text-sm text-muted-foreground">No products posted yet.</p>
                                )}

                                <p className="mt-3 text-xs text-muted-foreground">
                                    {f.products} {f.products === 1 ? 'product' : 'products'}
                                </p>
                                <div className="mt-3 flex gap-2">
                                    <button
                                        onClick={() => router.post(`/farmers/${f.id}/follow`, {}, { preserveScroll: true })}
                                        className={`rounded-full px-4 py-1.5 text-xs font-bold ${f.following ? 'border' : 'bg-[#0D3B2E] text-white'}`}
                                    >
                                        {f.following ? 'Following' : 'Follow'}
                                    </button>
                                    <Link href={`/messages?with=${f.id}`} className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold">
                                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                        Message
                                    </Link>
                                    <Link href={`/dashboard?q=${encodeURIComponent(f.name)}`} className="rounded-full border px-4 py-1.5 text-xs font-bold">
                                        View products
                                    </Link>
                                </div>
                            </div>
                        </Reveal>
                    ))}

                    {list.length === 0 && (
                        <p className="col-span-full rounded-2xl border p-8 text-center text-sm text-muted-foreground">
                            {q ? 'No farmers match your search.' : 'No farmers yet.'}
                        </p>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}