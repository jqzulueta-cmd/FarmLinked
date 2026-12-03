import Logo from '@/components/logo';
import AppearanceToggleDropdown from '@/components/appearance-dropdown';
import BackButton from '@/components/back-button';
import CountBadge from '@/components/count-badge';
import SkipLink from '@/components/skip-link';
import BottomNav from '@/components/bottom-nav';
import NotificationsBell from '@/components/notifications-bell';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { UserMenuContent } from '@/components/user-menu-content';
import { useInitials } from '@/hooks/use-initials';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { ClipboardList, LayoutDashboard, MessageCircle, Package, Truck } from 'lucide-react';

const TABS = [
    { title: 'Dashboard', href: '/farmer' },
    { title: 'Products', href: '/farmer/products' },
    { title: 'Orders', href: '/farmer/orders' },
    { title: 'Delivery', href: '/farmer/delivery' },
    { title: 'Harvests', href: '/farmer/harvests' },
    { title: 'Earnings', href: '/farmer/earnings' },
    { title: 'Reviews', href: '/farmer/reviews' },
];

const PHONE_TABS = [
    { title: 'Dashboard', href: '/farmer', icon: LayoutDashboard },
    { title: 'Products', href: '/farmer/products', icon: Package },
    { title: 'Orders', href: '/farmer/orders', icon: ClipboardList },
    { title: 'Delivery', href: '/farmer/delivery', icon: Truck },
];
const PHONE_MORE = [
    { title: 'Harvests', href: '/farmer/harvests' },
    { title: 'Earnings', href: '/farmer/earnings' },
    { title: 'Reviews', href: '/farmer/reviews' },
    { title: 'Back to home', href: '/dashboard' },
];

// Seller workspace: its own top bar with only seller pages. "Back to home" returns to the storefront.
// The courier portal reuses this bar (courier = true): one page, no tabs and no shop links.
export default function SellerLayout({ children, courier = false }: { children: React.ReactNode; courier?: boolean }) {
    const { auth, unreadMessages } = usePage<SharedData & { unreadMessages?: number }>().props;
    const path = usePage().url.split('?')[0];
    const getInitials = useInitials();
    const tabs = courier ? [] : TABS;
    const active = (href: string) => (href === '/farmer' ? path === '/farmer' : path.startsWith(href));
    const tab = (on: boolean) =>
        `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition ${on ? 'bg-[#DCFCE7] font-bold text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#4ADE80]' : 'text-[#5A6B62] hover:bg-[#F3FCF4] hover:text-[#0D3B2E] dark:text-white/70 dark:hover:bg-white/5 dark:hover:text-white'}`;

    return (
        <div className="min-h-screen bg-[#F3FCF4] dark:bg-neutral-950">
            <SkipLink />
            <header className="sticky top-0 z-30 border-b border-[#E2E8DF] bg-white/95 text-[#0D3B2E] shadow-[0_1px_8px_rgba(13,59,46,0.05)] backdrop-blur-md print:hidden dark:border-[#263A30] dark:bg-[#0F1E17]/95 dark:text-white">
                <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
                    <Link href={courier ? '/courier' : '/farmer'} aria-label={courier ? 'My deliveries' : 'Seller dashboard'} className="flex shrink-0 items-center gap-2">
                        <Logo className="dark:[&>span]:text-white max-sm:[&>span]:hidden" />
                        <span className="rounded-full bg-[#DCFCE7] text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#4ADE80] px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase">{courier ? 'Courier' : 'Seller'}</span>
                    </Link>

                    <nav aria-label="Seller" className="hidden items-center gap-1 xl:flex">
                        {tabs.map((t) => (
                            <Link key={t.href} href={t.href} className={tab(active(t.href))}>
                                {t.title}
                            </Link>
                        ))}
                    </nav>

                    <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
                        {!courier && (
                            <>
                                <Link href="/dashboard" className="hidden h-10 items-center rounded-full border border-[#0D3B2E]/25 px-4 text-sm font-semibold hover:bg-[#F3FCF4] dark:border-white/30 dark:hover:bg-white/10 sm:inline-flex">
                                    Back to home
                                </Link>
                                <Link href="/messages" className="relative rounded-full bg-[#F0FDF4] text-[#15803D] ring-1 ring-[#22C55E]/20 flex size-10 items-center justify-center hover:bg-[#DCFCE7] dark:bg-[#22C55E]/10 dark:text-[#4ADE80] dark:hover:bg-[#22C55E]/20" aria-label="Messages">
                                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                                    <CountBadge count={unreadMessages ?? 0} />
                                </Link>
                            </>
                        )}
                        <NotificationsBell className="rounded-full bg-[#F0FDF4] text-[#15803D] ring-1 ring-[#22C55E]/20 flex size-10 items-center justify-center hover:bg-[#DCFCE7] dark:bg-[#22C55E]/10 dark:text-[#4ADE80] dark:hover:bg-[#22C55E]/20" />
                        <AppearanceToggleDropdown className="rounded-full bg-[#F0FDF4] text-[#15803D] ring-1 ring-[#22C55E]/20 [&_button]:rounded-full [&_button]:hover:bg-[#DCFCE7] dark:bg-[#22C55E]/10 dark:text-[#4ADE80] dark:[&_button]:hover:bg-[#22C55E]/20" />
                        <DropdownMenu>
                            <DropdownMenuTrigger aria-label="Account" className="rounded-full">
                                <Avatar className="size-9">
                                    <AvatarImage src={auth.user.avatar} alt={auth.user.name} />
                                    <AvatarFallback className="bg-[#0D3B2E] font-bold text-[#22C55E]">{getInitials(auth.user.name)}</AvatarFallback>
                                </Avatar>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-56" align="end">
                                <UserMenuContent user={auth.user} />
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

            </header>
            <main id="main" tabIndex={-1} className={`mx-auto w-full max-w-7xl space-y-4 px-4 py-6 outline-none sm:px-6 ${courier ? '' : 'max-xl:pb-28'}`}>
                {/* the navbar tabs need no Back button; inner pages (add or edit product) keep it */}
                {!courier && !TABS.some((t) => t.href === path) && <BackButton fallback="/farmer" />}
                <div key={path} className="fl-page">{children}</div>
            </main>
            {!courier && <BottomNav wide label="Seller" tabs={PHONE_TABS} more={PHONE_MORE} />}
        </div>
    );
}
