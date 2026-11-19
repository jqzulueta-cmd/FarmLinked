import PageHeader from '@/components/page-header';
import { Reveal } from '@/components/reveal';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';

const breadcrumbs = [{ title: 'Upcoming Harvests', href: '/upcoming-harvests' }];

type Harvest = { id: number; crop: string; farmer: string; date: string; qty: string; price: number; unit: string };

export default function UpcomingHarvests({ harvests }: { harvests: Harvest[] }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Upcoming Harvests" />
            <div className="flex flex-col gap-5">
                <PageHeader title="Upcoming Harvests" subtitle="Crops that will be ready soon. Pre-order before they sell out." />
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {harvests.length === 0 && (
                        <p className="col-span-full rounded-2xl border p-8 text-center text-sm text-muted-foreground">No upcoming harvests yet. <Link href="/dashboard" className="font-semibold text-[#0D3B2E] underline dark:text-[#D4F34A]">Browse the shop</Link></p>
                    )}
                    {harvests.map((h, i) => {
                        return (
                            <Reveal key={h.id} delay={(i % 3) * 80} className="fl-card rounded-2xl border bg-white p-5 shadow-[0_8px_30px_-4px_rgba(13,59,46,0.06)] dark:bg-neutral-900">
                                <div className="flex items-start justify-between">
                                    <h3 className="text-lg font-bold text-[#0D3B2E] dark:text-white">{h.crop}</h3>
                                    <span className="rounded-full bg-[#D4F34A] px-2.5 py-1 text-xs font-semibold text-[#0D3B2E]">Ready {h.date}</span>
                                </div>
                                <p className="mt-1 text-sm text-muted-foreground">by {h.farmer}</p>
                                <div className="mt-4 flex items-end justify-between">
                                    <div>
                                        <p className="font-label text-2xl font-bold">₱{h.price}<span className="text-sm font-normal text-muted-foreground">/{h.unit}</span></p>
                                        <p className="text-xs text-muted-foreground">{h.qty} expected</p>
                                    </div>
                                    <Link href={`/products/${h.id}`} className="rounded-full bg-[#0D3B2E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0a2f25]">
                                        Pre-order
                                    </Link>
                                </div>
                            </Reveal>
                        );
                    })}
                </div>
            </div>
        </AppLayout>
    );
}
