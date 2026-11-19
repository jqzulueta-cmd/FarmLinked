import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { CalendarDays } from 'lucide-react';

const breadcrumbs = [{ title: 'Harvest Schedule', href: '/farmer/harvests' }];

export default function FarmerHarvests() {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Harvest Schedule" />
            <div className="flex flex-col gap-5">
                <PageHeader title="Harvest Schedule" subtitle="Plan when your crops will be ready so buyers can pre-order ahead." />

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
            </div>
        </AppLayout>
    );
}