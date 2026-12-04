import Logo, { LogoMark } from '@/components/logo';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { UserMenuContent } from '@/components/user-menu-content';
import { type User } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Archive,
    BadgeCheck,
    CalendarDays,
    ChevronRight,
    ChevronUp,
    ClipboardList,
    FileText,
    Flag,
    History,
    Home,
    LayoutGrid,
    MessageSquare,
    Package,
    PlusCircle,
    RotateCcw,
    ShoppingCart,
    SquareCheckBig,
    Star,
    Store,
    Users,
    Wallet,
    type LucideIcon,
    Truck,
} from 'lucide-react';
import { Fragment } from 'react';

const MONO = "'Space Grotesk', ui-monospace, monospace";

type NavItem = {
    title: string;
    href: string;
    icon: LucideIcon;
    badge?: number;
    /* badge colour: amber = waiting for review, red = something went wrong */
    badgeTone?: 'amber' | 'red';
    exact?: boolean;
    /* small label shown above the first item of each group */
    section?: string;
    /* "switch side" links are drawn as a highlighted card with a hint line */
    card?: boolean;
    hint?: string;
};

/* FarmLinked sidebar: charcoal-green panel with a #22C55E active item, the same in light and dark mode. Variables are set on the root so the inset wrapper, the
   desktop sidebar and the mobile sheet all pick them up. */
const sidebarTheme = `
    html:root {
        --sidebar: #ffffff;
        --sidebar-foreground: #0D3B2E;
        --sidebar-primary: #22C55E;
        --sidebar-primary-foreground: #052e16;
        --sidebar-accent: rgba(13,59,46,0.06);
        --sidebar-accent-foreground: #0D3B2E;
        --sidebar-border: #E2E8DF;
        --sidebar-ring: #22C55E;
        --sb-bg: #ffffff;
        --sb-fg: #0D3B2E;
        --sb-text: rgba(13,59,46,0.78);
        --sb-icon: rgba(13,59,46,0.55);
        --sb-hover: rgba(13,59,46,0.06);
        --sb-hover-icon: #16A34A;
        --sb-card: rgba(13,59,46,0.04);
        --sb-card-hover: rgba(13,59,46,0.08);
        --sb-line: #E2E8DF;
        --sb-scroll: rgba(13,59,46,0.25);
    }
    html.dark {
        --sidebar: #0f1e17;
        --sidebar-foreground: #FFFFFF;
        --sidebar-accent: rgba(255,255,255,0.08);
        --sidebar-accent-foreground: #FFFFFF;
        --sidebar-border: rgba(255,255,255,0.10);
        --sb-bg: linear-gradient(180deg, #102219 0%, #0d1b14 60%, #0b1712 100%);
        --sb-fg: #ffffff;
        --sb-text: rgba(255,255,255,0.78);
        --sb-icon: rgba(255,255,255,0.6);
        --sb-hover: rgba(255,255,255,0.09);
        --sb-hover-icon: #4ADE80;
        --sb-card: rgba(255,255,255,0.08);
        --sb-card-hover: rgba(255,255,255,0.14);
        --sb-line: #263a30;
        --sb-scroll: rgba(255,255,255,0.25);
    }

    [data-sidebar="sidebar"] {
        overflow: hidden;
        background: var(--sb-bg);
        border-right: 1px solid var(--sb-line);
        font-family: 'Manrope', system-ui, sans-serif;
        color: var(--sb-fg);
    }
    /* anchors the decorations; the phone slide-out panel must keep its own fixed position */
    [data-sidebar="sidebar"]:not([data-mobile="true"]) {
        position: relative;
    }

    /* slim scrollbar so it is clear the list scrolls on very short screens */
    [data-sidebar="content"] {
        scrollbar-width: thin;
        scrollbar-color: var(--sb-scroll) transparent;
    }

    /* nav buttons */
    [data-sidebar="menu-button"] {
        height: 2.6rem;
        gap: 0.75rem;
        padding-inline: 0.9rem;
        border-radius: 9999px;
        font-size: 0.88rem;
        font-weight: 600;
        letter-spacing: -0.005em;
        color: var(--sb-text);
        transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
    }
    [data-sidebar="menu-button"] > svg:first-child {
        width: 1.15rem;
        height: 1.15rem;
        color: var(--sb-icon);
        transition: color 0.18s ease;
    }
    [data-sidebar="menu-button"]:hover {
        background: var(--sb-hover);
        color: var(--sb-fg);
        transform: translateX(2px);
    }
    [data-sidebar="menu-button"]:hover > svg:first-child { color: var(--sb-hover-icon); }

    [data-sidebar="menu-button"][data-active="true"],
    [data-sidebar="menu-button"][data-active="true"]:hover {
        background: #22C55E;
        color: #052e16;
        transform: none;
        box-shadow: 0 8px 20px -10px rgba(34,197,94,0.55);
    }
    [data-sidebar="menu-button"][data-active="true"] > svg:first-child { color: #052e16; }

    /* "switch side" card (Seller side / User side / Back to admin) */
    [data-sidebar="menu-button"].fl-switch {
        height: auto;
        min-height: 3.4rem;
        padding: 0.65rem 0.75rem;
        border-radius: 1rem;
        background: var(--sb-card);
        border: 1px solid rgba(34,197,94,0.35);
        color: var(--sb-fg);
    }
    [data-sidebar="menu-button"].fl-switch:hover {
        background: var(--sb-card-hover);
        border-color: rgba(34,197,94,0.7);
        transform: none;
    }
    [data-sidebar="menu-button"].fl-switch[data-active="true"],
    [data-sidebar="menu-button"].fl-switch[data-active="true"]:hover {
        background: var(--sb-card-hover);
        color: var(--sb-fg);
        box-shadow: none;
    }

    /* profile card */
    [data-sidebar="menu-button"].fl-profile {
        height: 3.4rem;
        padding-inline: 0.6rem 0.9rem;
        background: var(--sb-card);
        border: 1px solid var(--sb-line);
        backdrop-filter: blur(8px);
        color: var(--sb-fg);
    }
    [data-sidebar="menu-button"].fl-profile:hover {
        background: var(--sb-card-hover);
        transform: none;
    }

    /* collapsed to icons: every button becomes the same centered rounded square.
       !important is needed because the base sidebar sets its own size and padding
       with !important when collapsed. */
    [data-collapsible="icon"] [data-sidebar="menu-button"] {
        width: 2.6rem !important;
        height: 2.6rem !important;
        min-height: 0;
        padding: 0 !important;
        gap: 0 !important;
        justify-content: center;
        margin-inline: auto;
        border-radius: 0.9rem;
    }
    [data-collapsible="icon"] [data-sidebar="menu-item"] {
        display: flex;
        justify-content: center;
    }

    /* collapsed switch card: just the green icon tile */
    [data-collapsible="icon"] [data-sidebar="menu-button"].fl-switch {
        min-height: 2.6rem;
        background: transparent;
        border-color: transparent;
    }

    /* collapsed profile: only the round avatar, centered */
    [data-collapsible="icon"] [data-sidebar="menu-button"].fl-profile {
        width: 2.6rem !important;
        height: 2.6rem !important;
        padding: 0 !important;
        margin-inline: auto;
        justify-content: center;
        gap: 0;
        background: transparent;
        border-color: transparent;
        backdrop-filter: none;
    }

    /* shorter screens: tighter rows so everything fits without clipping */
    @media (max-height: 900px) {
        [data-sidebar="menu-button"] { height: 2.3rem; font-size: 0.85rem; }
        [data-sidebar="menu-button"].fl-switch { min-height: 3rem; padding: 0.5rem 0.65rem; }
        [data-sidebar="menu-button"].fl-profile { height: 3rem; }
    }
    @media (max-height: 760px) {
        [data-sidebar="menu-button"] { height: 2.1rem; }
        [data-sidebar="header"] { padding-top: 0.75rem !important; padding-bottom: 0.5rem !important; }
    }

    @media (prefers-reduced-motion: reduce) {
        [data-sidebar="menu-button"] { transition: none; }
        [data-sidebar="menu-button"]:hover { transform: none; }
    }
`;

/* Admin menu: shown only when the logged-in user has role = admin */
const adminItems: NavItem[] = [
    { title: 'Dashboard', href: '/admin', icon: LayoutGrid, exact: true },
    { title: 'Users', href: '/admin/users', icon: Users, section: 'People' },
    { title: 'Seller Requests', href: '/admin/seller-applications', icon: BadgeCheck, section: 'People' },
    { title: 'Courier Requests', href: '/admin/courier-applications', icon: Truck, section: 'People' },
    { title: 'Login Activity', href: '/admin/login-activity', icon: History, section: 'Records' },
    { title: 'Transactions', href: '/admin/payments', icon: Wallet, section: 'Records' },
    { title: 'Disputes', href: '/admin/disputes', icon: AlertTriangle, section: 'Records' },
    { title: 'Reports', href: '/admin/reports', icon: Flag, section: 'Records' },
    { title: 'Reviews', href: '/admin/reviews', icon: Star, section: 'Records' },
];

export function AppSidebar() {
    const page = usePage();
    const props = page.props as { unreadMessages?: number; auth?: { user?: { name?: string; role?: string; avatar?: string | null } } };
    const unread = Number(props.unreadMessages ?? 0);
    const initial = (props.auth?.user?.name ?? 'F').trim().charAt(0).toUpperCase();
    const isAdmin = props.auth?.user?.role === 'admin';
    const user = props.auth?.user as User | undefined;
    const isFarmer = props.auth?.user?.role === 'farmer';

    const memberItems: NavItem[] = [
        { title: 'Home', href: '/dashboard', icon: Home, exact: true, section: 'Browse' },
        { title: 'Upcoming Harvests', href: '/upcoming-harvests', icon: Archive, section: 'Browse' },
        { title: 'Farmers', href: '/farmers', icon: Users, section: 'Browse' },
        { title: 'My Pre-orders', href: '/pre-orders', icon: SquareCheckBig, section: 'My purchases' },
        { title: 'My Cart', href: '/cart', icon: ShoppingCart, section: 'My purchases' },
        { title: 'Orders & Receipts', href: '/orders', icon: FileText, section: 'My purchases' },
        { title: 'Cancellations & Refunds', href: '/cancellations-refunds', icon: RotateCcw, section: 'My purchases' },
        { title: 'Messages', href: '/messages', icon: MessageSquare, badge: unread, section: 'My purchases' },
    ];

    /* Seller menu: shown after an admin approves the seller application (role = farmer).
       Messages uses /farmer/messages so the sidebar stays on the seller side. */
    const farmerItems: NavItem[] = [
        { title: 'Seller Dashboard', href: '/farmer', icon: LayoutGrid, exact: true, section: 'Seller tools' },
        { title: 'My Products', href: '/farmer/products', icon: Package, exact: true, section: 'Seller tools' },
        { title: 'Add Product', href: '/farmer/products/create', icon: PlusCircle, exact: true, section: 'Seller tools' },
        { title: 'Incoming Orders', href: '/farmer/orders', icon: ClipboardList, exact: true, section: 'Orders & income' },
        { title: 'Harvest Schedule', href: '/farmer/harvests', icon: CalendarDays, exact: true, section: 'Orders & income' },
        { title: 'Sales & Earnings', href: '/farmer/earnings', icon: Wallet, exact: true, section: 'Orders & income' },
        { title: 'Messages', href: '/farmer/messages', icon: MessageSquare, badge: unread, exact: true, section: 'Community' },
        { title: 'Reviews', href: '/farmer/reviews', icon: Star, exact: true, section: 'Community' },
        { title: 'User side', href: '/dashboard', icon: Home, exact: true, section: 'Buying', card: true, hint: 'Browse & buy' },
    ];

    /* Admins can switch between the admin side and the user side */
    // account settings are opened from the admin Profile menu, so they keep the admin menu
    const inAdminArea = page.url.startsWith('/admin') || page.url.startsWith('/settings');
    const counts = (page.props as { adminCounts?: { applications: number; couriers: number; disputes: number; reports: number } | null }).adminCounts;
    const adminBadges: Record<string, Pick<NavItem, 'badge' | 'badgeTone'>> = {
        '/admin/seller-applications': { badge: counts?.applications, badgeTone: 'amber' },
        '/admin/courier-applications': { badge: counts?.couriers, badgeTone: 'amber' },
        '/admin/disputes': { badge: counts?.disputes, badgeTone: 'red' },
        '/admin/reports': { badge: counts?.reports, badgeTone: 'red' },
    };
    const adminMenu: NavItem[] = [
        ...adminItems.map((i) => ({ ...i, ...adminBadges[i.href] })),
        { title: 'View store', href: '/dashboard', icon: Store, exact: true, card: true, hint: 'See what buyers see' },
    ];
    // admins only browse the store: no cart, orders or refunds
    const userSideMenu: NavItem[] = [
        ...memberItems
            .filter((i) => i.section === 'Browse' || i.href === '/messages')
            .map((i) => ({ ...i, section: i.href === '/messages' ? 'Talk' : i.section })),
        { title: 'Back to admin', href: '/admin', icon: LayoutGrid, exact: true, section: 'Admin', card: true, hint: 'Admin dashboard' },
    ];

    /* Sellers can switch between the seller side and the user side */
    // '/farmer' (seller area) must not match '/farmers' (the list of farmers)
    const path = page.url.split('?')[0];
    const inFarmerArea = path === '/farmer' || path.startsWith('/farmer/');
    const farmerUserSide: NavItem[] = [
        ...memberItems,
        { title: 'Seller side', href: '/farmer', icon: Store, exact: true, section: 'Selling', card: true, hint: 'Sell your harvest' },
    ];

    const items = isAdmin ? (inAdminArea ? adminMenu : userSideMenu) : isFarmer ? (inFarmerArea ? farmerItems : farmerUserSide) : memberItems;
    const homeHref = isAdmin ? '/admin' : isFarmer ? '/farmer' : '/dashboard';

    /* the "switch side" card is pinned in the footer; only normal links scroll */
    const navItems = items.filter((i) => !i.card);
    const switchItem = items.find((i) => i.card);

    const isActive = (item: NavItem) => {
        const url = page.url.split('?')[0];
        return item.exact ? url === item.href : url.startsWith(item.href);
    };

    return (
        <>
            <style>{sidebarTheme}</style>

            <Sidebar collapsible="icon" variant="sidebar">
                {/* decoration: lime glow + layered meadow waves (same as login page) */}
                <div
                    className="pointer-events-none absolute -top-20 -left-16 hidden h-56 w-56 rounded-full bg-[#22C55E]/20 blur-3xl dark:block"
                    aria-hidden="true"
                />
                <svg
                    className="pointer-events-none absolute right-0 bottom-0 left-0 hidden h-44 w-full dark:block"
                    viewBox="0 0 300 180"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    <path d="M0 70C60 40 120 90 180 62S270 40 300 58V180H0Z" fill="#727E6E" opacity="0.35" />
                    <path d="M0 110C70 80 130 130 190 104S270 86 300 100V180H0Z" fill="#22C55E" opacity="0.16" />
                    <path d="M0 146C80 120 140 160 200 140S270 126 300 138V180H0Z" fill="#22C55E" opacity="0.10" />
                </svg>

                {/* brand */}
                <SidebarHeader className="relative z-10 px-4 pt-5 pb-3 group-data-[collapsible=icon]:px-2">
                    <Link
                        href={homeHref}
                        className="flex flex-col items-start gap-3 group-data-[collapsible=icon]:items-center"
                        aria-label="FarmLinked"
                    >
                        <LogoMark className="hidden h-9 w-11 group-data-[collapsible=icon]:block" />
                        <Logo className="group-data-[collapsible=icon]:hidden" />
                        {/* role badge */}
                        <span
                            className="flex items-center gap-2 rounded-full bg-[#22C55E]/15 px-3 py-1.5 text-[11px] font-medium tracking-[0.16em] text-[#15803D] uppercase group-data-[collapsible=icon]:hidden dark:text-[#22C55E]"
                            style={{ fontFamily: MONO }}
                        >
                            <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                            {isAdmin ? 'Admin' : isFarmer ? 'Farmer' : 'Member'} account
                        </span>
                    </Link>
                </SidebarHeader>

                {/* navigation (scrolls if the screen is very short) */}
                <SidebarContent className="relative z-10 px-3 py-2 group-data-[collapsible=icon]:px-2">
                    <SidebarMenu className="gap-1">
                        {navItems.map((item, index) => {
                            const active = isActive(item);
                            const showSection = !!item.section && item.section !== navItems[index - 1]?.section;
                            return (
                                <Fragment key={item.title}>
                                    {showSection && (
                                        <li className={index === 0 ? 'list-none pt-0' : 'list-none pt-3'}>
                                            <span
                                                className="block px-3.5 pb-1 text-[10.5px] font-medium tracking-[0.16em] text-[#0D3B2E]/55 uppercase group-data-[collapsible=icon]:hidden dark:text-white/60"
                                                style={{ fontFamily: MONO }}
                                            >
                                                {item.section}
                                            </span>
                                            <span
                                                className="mx-2 my-1 hidden h-px bg-[#0D3B2E]/15 group-data-[collapsible=icon]:block dark:bg-white/15"
                                                aria-hidden="true"
                                            />
                                        </li>
                                    )}
                                    <SidebarMenuItem>
                                        <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                                            <Link href={item.href} prefetch>
                                                <item.icon />
                                                <span className="truncate group-data-[collapsible=icon]:hidden">{item.title}</span>
                                                {!!item.badge && item.badge > 0 ? (
                                                    <span
                                                        className={`ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold group-data-[collapsible=icon]:hidden ${
                                                            active
                                                                ? 'bg-[#0D3B2E] text-[#22C55E]'
                                                                : item.badgeTone === 'amber'
                                                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                                                                  : item.badgeTone === 'red'
                                                                    ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-200'
                                                                    : 'bg-[#22C55E] text-[#0D3B2E]'
                                                        }`}
                                                    >
                                                        {item.badge}
                                                    </span>
                                                ) : (
                                                    active && (
                                                        <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[#0D3B2E] group-data-[collapsible=icon]:hidden" />
                                                    )
                                                )}
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                </Fragment>
                            );
                        })}
                    </SidebarMenu>
                </SidebarContent>

                {/* pinned: switch card + profile (always visible and clickable) */}
                <SidebarFooter className="relative z-10 px-3 pt-2 pb-4 group-data-[collapsible=icon]:px-2">
                    <SidebarMenu>
                        {switchItem && (
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={isActive(switchItem)} tooltip={switchItem.title} className="fl-switch">
                                    <Link href={switchItem.href} prefetch>
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22C55E] text-[#0D3B2E]">
                                            <switchItem.icon className="!h-[1.15rem] !w-[1.15rem]" />
                                        </span>
                                        <span className="flex min-w-0 flex-col text-left group-data-[collapsible=icon]:hidden">
                                            <span className="truncate text-sm leading-tight font-bold">{switchItem.title}</span>
                                            {switchItem.hint && (
                                                <span className="truncate text-[11.5px] font-medium text-[#0D3B2E]/65 dark:text-white/65">
                                                    {switchItem.hint}
                                                </span>
                                            )}
                                        </span>
                                        <ChevronRight className="ml-auto !h-4 !w-4 shrink-0 text-[#22C55E] group-data-[collapsible=icon]:hidden" />
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        )}

                        <SidebarMenuItem>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <SidebarMenuButton tooltip="Profile" className="fl-profile group">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#22C55E] text-sm font-bold text-[#0D3B2E]">
                                            {props.auth?.user?.avatar ? (
                                                <img src={props.auth.user.avatar} alt="" className="h-full w-full object-cover" />
                                            ) : (
                                                initial
                                            )}
                                        </span>
                                        <span className="font-semibold group-data-[collapsible=icon]:hidden">Profile</span>
                                        <ChevronUp className="ml-auto !h-4 !w-4 text-[#0D3B2E]/60 transition-transform group-data-[collapsible=icon]:hidden group-data-[state=closed]:rotate-180 dark:text-white/70" />
                                    </SidebarMenuButton>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent side="top" align="start" className="w-60 rounded-2xl p-1.5 shadow-xl">
                                    {user && <UserMenuContent user={user} />}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarFooter>
            </Sidebar>
        </>
    );
}
