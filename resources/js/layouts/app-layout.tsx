import BuyerLayout from '@/layouts/buyer-layout';
import SellerLayout from '@/layouts/seller-layout';
import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { usePage, usePoll } from '@inertiajs/react';

interface AppLayoutProps {
    children: React.ReactNode;
    breadcrumbs?: BreadcrumbItem[];
}

// Admins keep the sidebar; sellers get their own workspace on /farmer/*; everything else is the storefront.
export default ({ children, breadcrumbs, ...props }: AppLayoutProps) => {
    const { auth } = usePage<SharedData>().props;
    // live updates: re-fetch this page's data every 10 s without a loading bar (Inertia slows it down in background tabs)
    usePoll(10000, { showProgress: false });
    const role = auth.user.role;
    const path = usePage().url.split('?')[0];
    if (role === 'farmer' && (path === '/farmer' || path.startsWith('/farmer/'))) return <SellerLayout>{children}</SellerLayout>;
    if (role === 'courier') return <SellerLayout courier>{children}</SellerLayout>;
    if (role !== 'admin') return <BuyerLayout>{children}</BuyerLayout>;

    return (
        <AppLayoutTemplate breadcrumbs={breadcrumbs} {...props}>
            {children}
        </AppLayoutTemplate>
    );
};
