import { Stars } from '@/components/stars';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { Star } from 'lucide-react';

type R = { id: number; rating: number; comment: string | null; created_at: string; reviewer: string; product: string | null };

export default function FarmerReviews({ reviews, average }: { reviews: R[]; average: number }) {
    return (
        <AppLayout breadcrumbs={[{ title: 'Reviews', href: '/farmer/reviews' }]}>
            <Head title="Reviews" />
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-[#0D3B2E] md:text-4xl dark:text-white">Reviews</h1>
                    <p className="mt-1 text-muted-foreground">What buyers said about you and your products.</p>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    <div className="flex items-center justify-between rounded-3xl bg-[#0D3B2E] p-6 text-white">
                        <div>
                            <p className="text-sm font-medium text-white/70">Average rating</p>
                            <p className="mt-1 text-4xl font-bold tracking-tight">{reviews.length ? average : '–'}</p>
                        </div>
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D4F34A] text-[#0D3B2E]">
                            <Star className="h-5 w-5" />
                        </span>
                    </div>
                    <div className="rounded-3xl border bg-[#F1F6EA] p-6 text-[#0D3B2E] dark:bg-card dark:text-white">
                        <p className="text-sm font-medium opacity-70">Total reviews</p>
                        <p className="mt-1 text-4xl font-bold tracking-tight">{reviews.length}</p>
                    </div>
                </div>

                {reviews.length === 0 ? (
                    <p className="rounded-3xl border bg-white px-6 py-16 text-center text-sm text-muted-foreground dark:bg-card">
                        No reviews yet. Buyers can review a product once their order has shipped.
                    </p>
                ) : (
                    <div className="grid gap-3">
                        {reviews.map((r) => (
                            <div key={r.id} className="rounded-2xl border bg-white p-5 dark:bg-card">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <Stars value={r.rating} size={16} />
                                    <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</span>
                                </div>
                                {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
                                <p className="mt-2 text-xs text-muted-foreground">
                                    {r.reviewer}
                                    {r.product ? ` · ${r.product}` : ''}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
