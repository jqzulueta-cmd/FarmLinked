import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';

const breadcrumbs = [{ title: 'Market Prices', href: '/market-prices' }];

type Price = { crop: string; price: number; change: number };

const prices: Price[] = [];

export default function MarketPrices() {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Market Prices" />
            <div className="flex flex-col gap-4 p-4">
                <PageHeader title="Market Prices" subtitle="Current price per kilo and the change from last week." />
                <div className="overflow-x-auto rounded-2xl border">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-[#0D3B2E] text-white">
                            <tr>
                                <th className="px-4 py-3">Crop</th>
                                <th className="px-4 py-3">Price per kg</th>
                                <th className="px-4 py-3">Weekly change</th>
                            </tr>
                        </thead>
                        <tbody>
                            {prices.map((p) => (
                                <tr key={p.crop} className="border-t">
                                    <td className="px-4 py-3 font-semibold">{p.crop}</td>
                                    <td className="px-4 py-3">₱{p.price}</td>
                                    <td className={`px-4 py-3 font-semibold ${p.change > 0 ? 'text-green-600' : p.change < 0 ? 'text-red-600' : 'text-muted-foreground'}`}>
                                        {p.change > 0 ? '+' : ''}{p.change}%
                                    </td>
                                </tr>
                            ))}
                            {prices.length === 0 && (
                                <tr>
                                    <td colSpan={3} className="px-4 py-8 text-center text-muted-foreground">No prices yet.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}
