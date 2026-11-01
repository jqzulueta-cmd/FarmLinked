import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { useState } from 'react';

const breadcrumbs = [{ title: 'Upcoming Harvests', href: '/upcoming-harvests' }];

type Harvest = { id: number; crop: string; farmer: string; date: string; qty: string; price: number };

const harvests: Harvest[] = [];

export default function UpcomingHarvests() {
    const [reserved, setReserved] = useState<number[]>([]);
    const toggle = (id: number) => setReserved((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Upcoming Harvests" />
            <div className="flex flex-col gap-4 p-4">
                <PageHeader title="Upcoming Harvests" subtitle="Crops that will be ready soon. Pre-order before they sell out." />
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {harvests.length === 0 && (
                        <p className="col-span-full rounded-2xl border p-8 text-center text-sm text-muted-foreground">No upcoming harvests yet.</p>
                    )}
                    {harvests.map((h) => {
                        const on = reserved.includes(h.id);
                        return (
                            <div key={h.id} className="rounded-2xl border p-5 shadow-sm">
                                <div className="flex items-start justify-between">
                                    <h3 className="text-lg font-bold text-[#004839] dark:text-white">{h.crop}</h3>
                                    <span className="rounded-full bg-[#E5FB6E] px-2.5 py-1 text-xs font-semibold text-[#004839]">Ready {h.date}</span>
                                </div>
                                <p className="mt-1 text-sm text-muted-foreground">by {h.farmer}</p>
                                <div className="mt-4 flex items-end justify-between">
                                    <div>
                                        <p className="text-2xl font-bold">₱{h.price}<span className="text-sm font-normal text-muted-foreground">/kg</span></p>
                                        <p className="text-xs text-muted-foreground">{h.qty} expected</p>
                                    </div>
                                    <button
                                        onClick={() => toggle(h.id)}
                                        className={`rounded-full px-4 py-2 text-sm font-semibold ${on ? 'bg-[#004839] text-white' : 'bg-[#E5FB6E] text-[#004839]'}`}
                                    >
                                        {on ? 'Pre-ordered' : 'Pre-order'}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </AppLayout>
    );
}