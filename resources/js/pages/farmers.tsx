import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { useState } from 'react';

const breadcrumbs = [{ title: 'Farmers', href: '/farmers' }];

type Farmer = { id: number; name: string; place: string; crops: string[]; rating: number };

const farmers: Farmer[] = [];

export default function Farmers() {
    const [q, setQ] = useState('');
    const list = farmers.filter((f) => (f.name + f.place + f.crops.join(' ')).toLowerCase().includes(q.toLowerCase()));

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Farmers" />
            <div className="flex flex-col gap-4 p-4">
                <PageHeader title="Farmers" subtitle="Find local farmers and what they grow.">
                    <input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Search name, place or crop"
                        className="w-64 rounded-full border px-4 py-2 text-sm outline-none focus:border-[#004839]"
                    />
                </PageHeader>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {list.map((f) => (
                        <div key={f.id} className="flex gap-4 rounded-2xl border p-5 shadow-sm">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E5FB6E] text-lg font-bold text-[#004839]">{f.name[0]}</span>
                            <div>
                                <h3 className="font-bold text-[#004839] dark:text-white">{f.name}</h3>
                                <p className="text-sm text-muted-foreground">{f.place}</p>
                                <p className="mt-2 text-sm">{f.crops.join(', ')}</p>
                                <p className="text-xs text-muted-foreground">Rating {f.rating}</p>
                            </div>
                        </div>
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