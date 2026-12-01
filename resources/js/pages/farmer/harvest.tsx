import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { CalendarDays } from 'lucide-react';

const breadcrumbs = [{ title: 'Harvest Schedule', href: '/farmer/harvests' }];

type Row = { id: number; name: string; date: string; past: boolean; stock: number; unit: string; ordered: number; status: string };

export default function FarmerHarvests({ rows }: { rows: Row[] }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Harvest Schedule" />
            <div className="flex flex-col gap-5">
                <PageHeader title="Harvest Schedule" subtitle="When your crops will be ready, and how much buyers already pre-ordered." />

                {rows.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 rounded-2xl border p-10 text-center">
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D4F34A] text-[#0D3B2E]">
                            <CalendarDays className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <p className="text-base font-bold text-[#0D3B2E] dark:text-white">Nothing scheduled yet</p>
                        <p className="max-w-sm text-sm text-muted-foreground">Set a harvest date when you add a product and it will be listed here.</p>
                        <Link href="/farmer/products/create" className="mt-1 rounded-full bg-[#D4F34A] px-6 py-2.5 text-sm font-bold text-[#0D3B2E] hover:brightness-95">
                            Add product
                        </Link>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-2xl border bg-white dark:bg-card">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-[#0D3B2E] text-white">
                                <tr>
                                    <th className="px-4 py-3">Harvest</th>
                                    <th className="px-4 py-3">Crop</th>
                                    <th className="px-4 py-3">Pre-ordered (to fill)</th>
                                    <th className="px-4 py-3">Still in stock</th>
                                    <th className="px-4 py-3">Listing</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((r) => (
                                    <tr key={r.id} className={`border-t ${r.past ? 'text-muted-foreground' : ''}`}>
                                        <td className="px-4 py-3 font-semibold">
                                            {r.date}
                                            {r.past && ' (harvested)'}
                                        </td>
                                        <td className="px-4 py-3">{r.name}</td>
                                        <td className="px-4 py-3">
                                            {r.ordered} {r.unit}
                                        </td>
                                        <td className="px-4 py-3">
                                            {r.stock} {r.unit}
                                        </td>
                                        <td className="px-4 py-3 capitalize">{r.status}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
