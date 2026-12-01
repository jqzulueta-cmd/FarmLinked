import AppearanceToggleDropdown from '@/components/appearance-dropdown';
import { Breadcrumbs } from '@/components/breadcrumbs';
import NotificationsBell from '@/components/notifications-bell';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { type BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({ breadcrumbs = [] }: { breadcrumbs?: BreadcrumbItemType[] }) {
    return (
        <header className="border-sidebar-border/50 flex h-16 shrink-0 items-center gap-2 border-b px-6 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-4">
            <div className="flex items-center gap-3">
                {/* Sidebar toggle as a real button */}
                <SidebarTrigger className="h-9 w-9 rounded-xl border border-[#D5DDD8] bg-white text-[#0D3B2E] hover:bg-[#E8F5EE] hover:text-[#0D3B2E] dark:border-neutral-700 dark:bg-neutral-900 dark:text-[#D4F34A] dark:hover:bg-neutral-800" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            <AppearanceToggleDropdown className="ml-auto [&_button]:h-[42px] [&_button]:w-[42px] [&_button]:rounded-xl [&_button]:border [&_button]:border-[#D5DDD8] [&_button]:bg-white [&_button]:text-[#0D3B2E] [&_button]:hover:bg-[#E8F5EE] [&_button]:hover:text-[#0D3B2E] dark:[&_button]:border-neutral-700 dark:[&_button]:bg-neutral-900 dark:[&_button]:text-[#D4F34A] dark:[&_button]:hover:bg-neutral-800" />
            <NotificationsBell className="rounded-xl border border-[#D5DDD8] bg-white px-3 py-2.5 text-[#0D3B2E] hover:bg-[#E8F5EE] dark:border-neutral-700 dark:bg-neutral-900 dark:text-[#D4F34A] dark:hover:bg-neutral-800" />
        </header>
    );
}