import Logo from '@/components/logo';
import BackButton from '@/components/back-button';
import AppearanceToggleDropdown from '@/components/appearance-dropdown';
import { Avatar,AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { UserMenuContent } from '@/components/user-menu-content';
import { useInitials } from '@/hooks/use-initials';
import { type SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import NotificationsBell from '@/components/notifications-bell';
import { ChevronDown, MessageCircle, ShoppingCart } from 'lucide-react';

const NAV = [
    { title: 'Shop', href: '/dashboard' },
    { title: 'Farmers', href: '/farmers' },
    { title: 'Upcoming Harvests', href: '/upcoming-harvests' },
    { title: 'Orders', href: '/orders' },
];
const MORE = [
    { title: 'Pre-orders', href: '/pre-orders' },
    { title: 'Cancellations & Refunds', href: '/cancellations-refunds' },
    { title: 'Wishlist', href: '/wishlist' },
    { title: 'Messages', href: '/messages' },
];


// Storefront shell for buyers and sellers: top bar (admins keep the sidebar).
export default function BuyerLayout({ children }: { children: React.ReactNode }) {
    const { auth, cartCount, unreadMessages } = usePage<SharedData & { cartCount?: number; unreadMessages?: number }>().props;

    // near real time: refresh the message badge and cart count every 15 s (the bell polls itself)
    useEffect(() => {
        const t = setInterval(() => router.reload({ only: ['unreadMessages', 'cartCount'] }), 15000);
        return () => clearInterval(t);
    }, []);
    const { url } = usePage();
    const getInitials = useInitials();
    const link = (active: boolean) =>
        `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition ${active ? 'bg-white/10 font-semibold text-[#D1F047]' : 'text-white/75 hover:text-white'}`;

    return (
        <div className="min-h-screen bg-[#F3FCF4] dark:bg-neutral-950">
            <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0a1914]/90 text-white backdrop-blur-md print:hidden">
                <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
                    <Link href="/dashboard" aria-label="FarmLinked home" className="flex shrink-0 items-center gap-2">
                        <Logo tone="light" className="[&>span]:hidden sm:[&>span]:inline" />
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
                                        <Link href={n.href}>{n.title}</Link>
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </nav>

                    <div className="ml-auto flex items-center gap-2 sm:gap-3">
                        <Link href="/messages" className="relative rounded-lg bg-white/10 px-3 py-2.5 text-sm font-medium hover:bg-white/20" aria-label="Messages">
                            <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            {!!unreadMessages && <span className="absolute -top-1 -right-1 rounded-full bg-red-600 px-1.5 text-[10px] font-bold">{unreadMessages}</span>}
                        </Link>
                        <NotificationsBell className="rounded-lg bg-white/10 px-3 py-2.5 hover:bg-white/20" />
                        <Link href="/cart" aria-label={`Cart, ${cartCount ?? 0} items`} className="inline-flex h-10 items-center gap-2 rounded-lg bg-white/10 px-3 text-sm font-medium hover:bg-white/20">
                            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                            <span className="hidden sm:inline">Cart ·</span> {cartCount ?? 0}
                        </Link>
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

                {/* phones/tablets: all links in a scrollable row */}
                <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-4 pb-2 lg:hidden">
                    {[...NAV, ...MORE].map((n) => (
                        <Link key={n.href} href={n.href} className={link(url.split('?')[0] === n.href)}>
                            {n.title}
                        </Link>
                    ))}
                </nav>
            </header>
            <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 sm:px-6">
                {url.split('?')[0] !== '/dashboard' && <div className="print:hidden"><BackButton fallback="/dashboard" /></div>}
                <div key={url} className="fl-page">{children}</div>
            </main>
        </div>
    );
}
