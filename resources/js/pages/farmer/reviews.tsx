import PageHeader from '@/components/page-header';
import { StatCard } from '@/components/seller-ui';
import { Stars } from '@/components/stars';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';

type R = { id: number; rating: number; comment: string | null; created_at: string; reviewer: string; product: string | null };

export default function FarmerReviews({ reviews, average }: { reviews: R[]; average: number }) {
    return (
        <AppLayout breadcrumbs={[{ title: 'Reviews', href: '/farmer/reviews' }]}>
            <Head title="Reviews" />
            <div className="flex w-full flex-col gap-5">
                <PageHeader title="Reviews" subtitle="What buyers said about you and your products." />

                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    <StatCard strong label="Average rating" value={reviews.length ? `${average} / 5` : '–'} />
                    <StatCard label="Total reviews" value={reviews.length} />
                </div>

                {reviews.length === 0 ? (
                    <p className="fl-panel px-6 py-16 text-center text-sm text-muted-foreground dark:bg-card">
                        No reviews yet. Buyers can review a product once their order has shipped.
                    </p>
                ) : (
                    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-2">
                        {reviews.map((r) => (
                            <div key={r.id} className="fl-panel p-5 dark:bg-card">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <Stars value={r.rating} size={16} />
                                    <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</span>
                                </div>
                                {r.comment && <p className="mt-2 text-sm break-words">{r.comment}</p>}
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
