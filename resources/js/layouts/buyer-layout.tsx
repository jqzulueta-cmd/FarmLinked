import Logo from '@/components/logo';
import BackButton from '@/components/back-button';
import CountBadge from '@/components/count-badge';
import SkipLink from '@/components/skip-link';
import AppearanceToggleDropdown from '@/components/appearance-dropdown';
import { Avatar,AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { UserMenuContent } from '@/components/user-menu-content';
import { useInitials } from '@/hooks/use-initials';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import BottomNav from '@/components/bottom-nav';
import NavSearch from '@/components/nav-search';
import NotificationsBell from '@/components/notifications-bell';
import { CalendarClock, CalendarDays, ChevronDown, ClipboardList, Heart, House, MessageCircle, ReceiptText, ShoppingCart, Users } from 'lucide-react';

const NAV = [
    { title: 'Home', href: '/dashboard' },
    { title: 'Farmers', href: '/farmers' },
    { title: 'Upcoming Harvests', href: '/upcoming-harvests' },
    { title: 'Orders', href: '/orders' },
];
const MORE = [
    { title: 'Pre-orders', href: '/pre-orders', icon: CalendarClock },
    { title: 'Cancellations & Refunds', href: '/cancellations-refunds', icon: ReceiptText },
    { title: 'Wishlist', href: '/wishlist', icon: Heart },
];

// phones and tablets: the four main places sit in the bottom bar, the rest under More
const PHONE_TABS = [
    { title: 'Home', href: '/dashboard', icon: House },
    { title: 'Farmers', href: '/farmers', icon: Users },
    { title: 'Harvests', href: '/upcoming-harvests', icon: CalendarDays },
    { title: 'Orders', href: '/orders', icon: ClipboardList },
];

// Storefront shell for buyers and sellers: top bar (admins keep the sidebar).
export default function BuyerLayout({ children }: { children: React.ReactNode }) {
    const { auth, cartCount, unreadMessages } = usePage<SharedData & { cartCount?: number; unreadMessages?: number }>().props;

    const { url } = usePage();
    const getInitials = useInitials();
    const link = (active: boolean) =>
        `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition ${active ? 'bg-[#DCFCE7] font-bold text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#4ADE80]' : 'text-[#5A6B62] hover:bg-[#F3FCF4] hover:text-[#0D3B2E] dark:text-white/70 dark:hover:bg-white/5 dark:hover:text-white'}`;

    return (
        <div className="min-h-screen bg-[#F3FCF4] dark:bg-neutral-950">
            <SkipLink />
            <header className="sticky top-0 z-30 border-b border-[#E2E8DF] bg-white/95 text-[#0D3B2E] shadow-[0_1px_8px_rgba(13,59,46,0.05)] backdrop-blur-md print:hidden dark:border-[#263A30] dark:bg-[#0F1E17]/95 dark:text-white">
                <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
                    <Link href="/dashboard" aria-label="FarmLinked home" className="flex shrink-0 items-center gap-2">
                        <Logo className="dark:[&>span]:text-white max-sm:[&>span]:hidden" />
                    </Link>

                    <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
                        {NAV.map((n) => (
                            <Link key={n.href} href={n.href} className={link(url.split('?')[0] === n.href)}>
                                {n.title}
                            </Link>
                        ))}
                        <DropdownMenu>
                            <DropdownMenuTrigger className={`${link(false)} inline-flex items-center gap-1`}>
                                More <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start">
                                {MORE.map((n) => (
                                    <DropdownMenuItem key={n.href} asChild>
                                        <Link href={n.href}><n.icon className="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" aria-hidden="true" />{n.title}</Link>
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </nav>

                    <NavSearch />

                    <div className="flex items-center gap-1.5 sm:gap-3 xl:ml-auto">
                        <Link href="/messages" className="relative rounded-full bg-[#F0FDF4] text-[#15803D] ring-1 ring-[#22C55E]/20 flex size-10 items-center justify-center text-sm font-medium hover:bg-[#DCFCE7] dark:bg-[#22C55E]/10 dark:text-[#4ADE80] dark:hover:bg-[#22C55E]/20" aria-label="Messages">
                            <MessageCircle className="h-5 w-5" aria-hidden="true" />
                            <CountBadge count={unreadMessages ?? 0} />
                        </Link>
                        <NotificationsBell className="rounded-full bg-[#F0FDF4] text-[#15803D] ring-1 ring-[#22C55E]/20 flex size-10 items-center justify-center hover:bg-[#DCFCE7] dark:bg-[#22C55E]/10 dark:text-[#4ADE80] dark:hover:bg-[#22C55E]/20" />
                        <Link href="/cart" className="relative inline-flex h-10 items-center gap-2 rounded-full bg-[#22C55E] px-4 text-sm font-bold text-[#0D3B2E] hover:brightness-95">
                            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                            <span className="max-xl:sr-only">Cart · </span>
                            {cartCount ?? 0}
                            {!!cartCount && (
                                <span className="absolute -top-1 -right-1 flex h-3 w-3" aria-hidden="true">
                                    <span className="absolute h-full w-full animate-ping rounded-full bg-[#FACC15] opacity-75 motion-reduce:hidden" />
                                    <span className="relative h-3 w-3 rounded-full border-2 border-white bg-[#FACC15] shadow-[0_0_8px_2px_rgba(250,204,21,0.7)]" />
                                </span>
                            )}
                        </Link>
                        {/* very narrow phones: the theme switch stays reachable in Settings > Appearance */}
                        <AppearanceToggleDropdown className="rounded-full bg-[#F0FDF4] text-[#15803D] ring-1 ring-[#22C55E]/20 max-[419px]:hidden [&_button]:rounded-full [&_button]:hover:bg-[#DCFCE7] dark:bg-[#22C55E]/10 dark:text-[#4ADE80] dark:[&_button]:hover:bg-[#22C55E]/20" />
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
            <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl space-y-4 px-4 py-6 outline-none max-lg:pb-28 sm:px-6">
                {/* no Back button on pages the navbar already links to, nor on order confirmation (history.back() lands on the spent checkout POST, 400) */}
                {![...NAV, ...MORE, { href: '/messages' }].some((n) => n.href === url.split('?')[0]) && !/^\/orders\/\d+\/confirmation/.test(url) &&<div className="print:hidden"><BackButton fallback="/dashboard" /></div>}
                <div key={url} className="fl-page">{children}</div>
            </main>
            <BottomNav label="Main" tabs={PHONE_TABS} more={MORE} />
        </div>
    );
}
