import PageHeader from '@/components/page-header';
import { Reveal } from '@/components/reveal';
import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, Link, router } from '@inertiajs/react';
import { Heart } from 'lucide-react';

type P = { id: number; name: string; price: number; unit: string; stock: number; photo: string | null; farmer: string | null };

export default function Wishlist({ products }: { products: P[] }) {
    return (
        <AppLayout breadcrumbs={[{ title: 'Wishlist', href: '/wishlist' }]}>
            <Head title="Wishlist" />
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:p-6">
                <PageHeader title="Wishlist" subtitle="Products you saved for later." />
                {products.length === 0 ? (
                    <p className="rounded-2xl border p-10 text-center text-sm text-muted-foreground">
                        Nothing saved yet. Tap the heart on a product to save it.{' '}
                        <Link href="/dashboard" className="font-semibold underline">Browse the shop</Link>
                    </p>
                ) : (
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
                        {products.map((p, i) => (
                            <Reveal key={p.id} delay={(i % 4) * 70} className="fl-card group overflow-hidden rounded-2xl border bg-white shadow-[0_8px_30px_-4px_rgba(13,59,46,0.06)] dark:bg-neutral-900">
                                <Link href={`/products/${p.id}`} className="block h-40 bg-[#E6EFE1] dark:bg-neutral-800">
                                    {p.photo && <img src={p.photo} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
                                </Link>
                                <div className="space-y-1 p-4">
                                    <p className="font-bold">{p.name}</p>
                                    <p className="text-xs text-muted-foreground">{p.farmer}</p>
                                    <p className="font-extrabold text-[#0D3B2E] dark:text-[#D4F34A]">₱{p.price.toLocaleString()} / {unitLabel(p.unit)}</p>
                                    <button
                                        onClick={() => router.post(`/wishlist/${p.id}`, {}, { preserveScroll: true })}
                                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-red-600"
                                    >
                                        <Heart className="h-3.5 w-3.5 fill-red-600" aria-hidden="true" /> Remove
                                    </button>
                                </div>
                            </Reveal>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
