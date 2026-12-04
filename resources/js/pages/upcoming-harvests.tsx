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
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {harvests.length === 0 && (
                        <p className="fl-panel col-span-full p-8 text-center text-sm text-muted-foreground">No upcoming harvests yet. <Link href="/dashboard" className="font-semibold text-[#0D3B2E] underline dark:text-[#22C55E]">Browse the shop</Link></p>
                    )}
                    {harvests.map((h, i) => {
                        return (
                            <Reveal key={h.id} delay={(i % 3) * 80} className="fl-card fl-panel flex flex-col gap-3 p-5">
                                <span className="w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Ready {h.date}</span>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h3 className="text-lg font-bold text-[#0D3B2E] dark:text-white">{h.crop}</h3>
                                        <p className="text-sm text-muted-foreground">by {h.farmer}</p>
                                    </div>
                                    <p className="font-label shrink-0 text-[22px] leading-tight font-extrabold text-[#0D3B2E] dark:text-[#22C55E]">
                                        ₱{h.price}
                                        <span className="text-sm font-normal text-muted-foreground">/{h.unit}</span>
                                    </p>
                                </div>
                                <p className="rounded-xl bg-[#F3FCF4] px-3 py-2 text-sm text-muted-foreground dark:bg-white/5">{h.qty} expected</p>
                                <Link href={`/products/${h.id}`} className="mt-auto flex h-11 items-center justify-center rounded-full bg-[#22C55E] text-sm font-bold text-[#0D3B2E] hover:brightness-95">
                                    Pre-order
                                </Link>
                            </Reveal>
                        );
                    })}
                </div>
            </div>
        </AppLayout>
    );
}
