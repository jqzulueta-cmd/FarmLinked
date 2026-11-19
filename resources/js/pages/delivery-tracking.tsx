import PageHeader, { StatusBadge } from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';

const breadcrumbs = [{ title: 'Delivery Tracking', href: '/delivery-tracking' }];

const steps = ['Order placed', 'Packed', 'Out for delivery', 'Delivered'];

type Delivery = { id: string; item: string; eta: string; step: number };

const deliveries: Delivery[] = [];

export default function DeliveryTracking() {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Delivery Tracking" />
            <div className="flex flex-col gap-4 p-4">
                <PageHeader title="Delivery Tracking" subtitle="Follow your orders from the farm to your door." />
                {deliveries.length === 0 && (
                    <p className="rounded-2xl border p-8 text-center text-sm text-muted-foreground">No deliveries to track yet.</p>
                )}
                {deliveries.map((d) => (
                    <div key={d.id} className="rounded-2xl border p-5 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <p className="font-bold text-[#0D3B2E] dark:text-white">{d.id}</p>
                                <p className="text-sm text-muted-foreground">{d.item}</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm text-muted-foreground">{d.step === 3 ? d.eta : `Arrives ${d.eta}`}</span>
                                <StatusBadge status={d.step === 3 ? 'Delivered' : 'Confirmed'} />
                            </div>
                        </div>
                        <ol className="mt-5 grid grid-cols-4 gap-2">
                            {steps.map((s, i) => (
                                <li key={s} className="flex flex-col items-center gap-2 text-center">
                                    <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${i <= d.step ? 'bg-[#0D3B2E] text-[#D4F34A]' : 'bg-neutral-200 text-neutral-500'}`}>
                                        {i <= d.step ? '✓' : i + 1}
                                    </span>
                                    <span className={`text-xs ${i <= d.step ? 'font-semibold' : 'text-muted-foreground'}`}>{s}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                ))}
            </div>
        </AppLayout>
    );
}
