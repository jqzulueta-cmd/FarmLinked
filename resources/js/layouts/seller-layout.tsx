import Logo from '@/components/logo';
import AppearanceToggleDropdown from '@/components/appearance-dropdown';
import BackButton from '@/components/back-button';
import NotificationsBell from '@/components/notifications-bell';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { UserMenuContent } from '@/components/user-menu-content';
import { useInitials } from '@/hooks/use-initials';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { MessageCircle } from 'lucide-react';

const TABS = [
    { title: 'Dashboard', href: '/farmer' },
    { title: 'Products', href: '/farmer/products' },
    { title: 'Orders', href: '/farmer/orders' },
    { title: 'Harvests', href: '/farmer/harvests' },
    { title: 'Earnings', href: '/farmer/earnings' },
    { title: 'Reviews', href: '/farmer/reviews' },
];

// Seller workspace: its own top bar with only seller pages. "Back to shop" returns to the storefront.
// The courier portal reuses this bar (courier = true): one page, no tabs and no shop links.
export default function SellerLayout({ children, courier = false }: { children: React.ReactNode; courier?: boolean }) {
    const { auth, unreadMessages } = usePage<SharedData & { unreadMessages?: number }>().props;
    const path = usePage().url.split('?')[0];
    const getInitials = useInitials();
    const tabs = courier ? [] : TABS;
    const active = (href: string) => (href === '/farmer' ? path === '/farmer' : path.startsWith(href));
    const tab = (on: boolean) =>
        `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition ${on ? 'bg-white/10 font-semibold text-[#D1F047]' : 'text-white/75 hover:text-white'}`;

    return (
        <div className="min-h-screen bg-[#F3FCF4] dark:bg-neutral-950">
            <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0a1914]/90 text-white backdrop-blur-md print:hidden">
                <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
                    <Link href={courier ? '/courier' : '/farmer'} aria-label={courier ? 'My deliveries' : 'Seller dashboard'} className="flex shrink-0 items-center gap-2">
                        <Logo tone="light" className="[&>span]:hidden sm:[&>span]:inline" />
                        <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase">{courier ? 'Courier' : 'Seller'}</span>
                    </Link>

                    <nav aria-label="Seller" className="hidden items-center gap-1 lg:flex">
                        {tabs.map((t) => (
                            <Link key={t.href} href={t.href} className={tab(active(t.href))}>
                                {t.title}
                            </Link>
                        ))}
                    </nav>

                    <div className="ml-auto flex items-center gap-2 sm:gap-3">
                        {!courier && (
                            <>
                                <Link href="/dashboard" className="hidden h-10 items-center rounded-full border border-white/30 px-4 text-sm font-semibold hover:bg-white/10 sm:inline-flex">
                                    Back to shop
                                </Link>
                                <Link href="/messages" className="relative rounded-lg bg-white/10 px-3 py-2.5 hover:bg-white/20" aria-label="Messages">
                                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                                    {!!unreadMessages && <span className="absolute -top-1 -right-1 rounded-full bg-red-600 px-1.5 text-[10px] font-bold">{unreadMessages}</span>}
                                </Link>
                            </>
                        )}
                        <NotificationsBell className="rounded-lg bg-white/10 px-3 py-2.5 hover:bg-white/20" />
                        <AppearanceToggleDropdown className="rounded-lg bg-white/10 text-white [&_button]:text-white [&_button]:hover:bg-white/20 [&_button]:hover:text-white" />
                        <DropdownMenu>
                            <DropdownMenuTrigger aria-label="Account" className="rounded-full">
                                <Avatar className="size-9">
                                    <AvatarImage src={auth.user.avatar} alt={auth.user.name} />
                                    <AvatarFallback className="bg-[#D4F34A] font-bold text-[#0D3B2E]">{getInitials(auth.user.name)}</AvatarFallback>
                                </Avatar>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-56" align="end">
                                <UserMenuContent user={auth.user} />
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {/* phones/tablets: tabs in a scrollable row */}
                <nav aria-label="Seller" hidden={courier} className="flex gap-1 overflow-x-auto px-4 pb-2 lg:hidden">
                    {TABS.map((t) => (
                        <Link key={t.href} href={t.href} className={tab(active(t.href))}>
                            {t.title}
                        </Link>
                    ))}
                    <Link href="/dashboard" className={tab(false)}>
                        Back to shop
                    </Link>
                </nav>
            </header>
            <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 sm:px-6">
                {!courier && path !== '/farmer' && <BackButton fallback="/farmer" />}
                <div key={path} className="fl-page">{children}</div>
            </main>
        </div>
    );
}
