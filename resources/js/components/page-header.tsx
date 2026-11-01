import type { ReactNode } from 'react';

export default function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#004839] dark:text-white">{title}</h1>
                {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
            </div>
            {children}
        </div>
    );
}

const badgeColors: Record<string, string> = {
    Pending: 'bg-amber-100 text-amber-800',
    Confirmed: 'bg-blue-100 text-blue-800',
    Completed: 'bg-green-100 text-green-800',
    Delivered: 'bg-green-100 text-green-800',
    Approved: 'bg-green-100 text-green-800',
    Refunded: 'bg-green-100 text-green-800',
    Cancelled: 'bg-red-100 text-red-800',
    Rejected: 'bg-red-100 text-red-800',
    'Under review': 'bg-amber-100 text-amber-800',
};

export function StatusBadge({ status }: { status: string }) {
    return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badgeColors[status] ?? 'bg-neutral-100 text-neutral-700'}`}>{status}</span>;
}
