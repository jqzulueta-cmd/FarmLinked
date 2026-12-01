import BuyerLayout from '@/layouts/buyer-layout';
import SellerLayout from '@/layouts/seller-layout';
import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';

interface AppLayoutProps {
    children: React.ReactNode;
    breadcrumbs?: BreadcrumbItem[];
}

// Admins keep the sidebar; sellers get their own workspace on /farmer/*; everything else is the storefront.
export default ({ children, breadcrumbs, ...props }: AppLayoutProps) => {
    const { auth } = usePage<SharedData>().props;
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
