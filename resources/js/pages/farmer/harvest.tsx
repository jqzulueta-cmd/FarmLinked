import PageHeader from '@/components/page-header';
import { primaryButton } from '@/components/seller-ui';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { CalendarDays, Plus } from 'lucide-react';

const breadcrumbs = [{ title: 'Harvest Schedule', href: '/farmer/harvests' }];

type Row = { id: number; name: string; date: string; past: boolean; stock: number; unit: string; ordered: number; status: string; best_before: string | null; expired: boolean };

export default function FarmerHarvests({ rows }: { rows: Row[] }) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Harvest Schedule" />
            <div className="flex flex-col gap-5">
                <PageHeader title="Harvest Schedule" subtitle="When your crops will be ready, and how much buyers already pre-ordered.">
                    {/* the empty state below has its own button */}
                    {rows.length > 0 && (
                        <Link href="/farmer/products/create" className={primaryButton}>
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            Add product
                        </Link>
                    )}
                </PageHeader>

                {rows.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 fl-panel p-10 text-center">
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
                    <>
                    <ul className="space-y-3 md:hidden">
                        {rows.map((r) => (
                            <li key={r.id} className="fl-panel p-4 text-sm">
                                <div className="flex items-start justify-between gap-3">
                                    <p className="font-bold">{r.name}</p>
                                    <span className="shrink-0 rounded-full bg-[#E7F4E9] px-2.5 py-0.5 text-xs font-bold text-[#0D3B2E] capitalize">{r.status}</span>
                                </div>
                                <p className="text-muted-foreground">
                                    Harvest: {r.date}
                                    {r.past && ' (harvested)'}
                                </p>
                                {r.best_before && (
                                    <p className={r.expired ? 'font-semibold text-red-600' : 'text-muted-foreground'}>
                                        Best before: {r.best_before} {r.expired && '(Expired)'}
                                    </p>
                                )}
                                <dl className="mt-3 grid grid-cols-2 gap-3 border-t pt-3">
                                    <div>
                                        <dt className="text-xs text-muted-foreground">Pre-ordered (to fill)</dt>
                                        <dd className="font-bold">
                                            {r.ordered} {r.unit}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">Still in stock</dt>
                                        <dd className="font-bold">
                                            {r.stock} {r.unit}
                                        </dd>
                                    </div>
                                </dl>
                            </li>
                        ))}
                    </ul>
                    <div className="hidden overflow-x-auto fl-panel md:block">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-[#EDF6EF] text-xs font-bold tracking-wide text-[#5A6B62] uppercase dark:bg-white/5 dark:text-white/70">
                                <tr>
                                    <th className="px-4 py-3">Harvest</th>
                                    <th className="px-4 py-3">Crop</th>
                                    <th className="px-4 py-3">Best before</th>
                                    <th className="px-4 py-3">Pre-ordered (to fill)</th>
                                    <th className="px-4 py-3">Still in stock</th>
                                    <th className="px-4 py-3">Listing</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((r) => (
                                    <tr key={r.id} className={`border-t ${r.past ? 'text-muted-foreground' : ''} ${r.expired ? 'bg-red-50 dark:bg-red-900/20' : ''}`}>
                                        <td className="px-4 py-3 font-semibold">
                                            {r.date}
                                            {r.past && ' (harvested)'}
                                        </td>
                                        <td className="px-4 py-3">{r.name}</td>
                                        <td className="px-4 py-3">
                                            {r.best_before ? (
                                                <span className={r.expired ? 'text-red-600 font-semibold' : ''}>
                                                    {r.best_before} {r.expired && '(Expired)'}
                                                </span>
                                            ) : (
                                                <span className="text-muted-foreground">—</span>
                                            )}
                                        </td>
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
                    </>
                )}
            </div>
        </AppLayout>
    );
}
