import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import SkipLink from '@/components/skip-link';
import { type BreadcrumbItem } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Eye } from 'lucide-react';

export default function AppSidebarLayout({ children, breadcrumbs = [] }: { children: React.ReactNode; breadcrumbs?: BreadcrumbItem[] }) {
    // only admins use this layout; outside /admin and /settings they are looking at the store
    const url = usePage().url;
    const browsing = !url.startsWith('/admin') && !url.startsWith('/settings');

    return (
        <AppShell variant="sidebar">
            <SkipLink />
            <AppSidebar />
            <AppContent variant="sidebar" id="main" tabIndex={-1} className="outline-none">
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                {/* store pages get their padding from the buyer layout; admin pages pad themselves */}
                {browsing ? (
                    <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-6 sm:px-6">
                        <p
                            role="status"
                            className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#22C55E]/30 bg-[#F0FDF4] px-4 py-2.5 text-sm text-[#0D3B2E] dark:bg-[#22C55E]/10 dark:text-[#E5E7EB]"
                        >
                            <Eye className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]" aria-hidden="true" />
                            <span className="flex-1">Viewing the store as admin. Buying, wishlists and reviews are turned off.</span>
                            <Link href="/admin" className="font-bold underline">
                                Back to admin
                            </Link>
                        </p>
                        {children}
                    </div>
                ) : (
                    children
                )}
            </AppContent>
        </AppShell>
    );
}
