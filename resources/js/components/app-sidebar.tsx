import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import Logo from '@/components/logo';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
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
    History,
    Home,
    LayoutGrid,
    LogOut,
    MessageSquare,
    Flag,
    Package,
    PlusCircle,
    RotateCcw,
    Settings,
    ShoppingCart,
    SquareCheckBig,
    Star,
    Store,
    Users,
    Wallet,
    type LucideIcon,
} from 'lucide-react';
import { Fragment } from 'react';

const MONO = "'Space Grotesk', ui-monospace, monospace";

type NavItem = {
    title: string;
    href: string;
    icon: LucideIcon;
    badge?: number;
    exact?: boolean;
    /* small label shown above the first item of each group */
    section?: string;
    /* "switch side" links are drawn as a highlighted card with a hint line */
    card?: boolean;
    hint?: string;
};

/* FarmLinked sidebar: same deep-green + lime language as the landing and
   login pages. Variables are set on the root so the inset wrapper, the
   desktop sidebar and the mobile sheet all pick them up. */
const sidebarTheme = `
    html:root, html.dark {
        --sidebar: #0D3B2E;
        --sidebar-foreground: #FFFFFF;
        --sidebar-primary: #D4F34A;
        --sidebar-primary-foreground: #0D3B2E;
        --sidebar-accent: rgba(255,255,255,0.08);
        --sidebar-accent-foreground: #FFFFFF;
        --sidebar-border: rgba(255,255,255,0.10);
        --sidebar-ring: #D4F34A;
    }

    [data-sidebar="sidebar"] {
        overflow: hidden;
        background: linear-gradient(170deg, #0D3B2E 0%, #0a2f25 55%, #00241A 100%);
        font-family: 'Manrope', system-ui, sans-serif;
        color: #fff;
    }
    /* anchors the decorations; the phone slide-out panel must keep its own fixed position */
    [data-sidebar="sidebar"]:not([data-mobile="true"]) {
        position: relative;
    }

    /* slim scrollbar so it is clear the list scrolls on very short screens */
    [data-sidebar="content"] {
        scrollbar-width: thin;
        scrollbar-color: rgba(255,255,255,0.25) transparent;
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
        color: rgba(255,255,255,0.78);
        transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
    }
    [data-sidebar="menu-button"] > svg:first-child {
        width: 1.15rem;
        height: 1.15rem;
        color: rgba(255,255,255,0.6);
        transition: color 0.18s ease;
    }
    [data-sidebar="menu-button"]:hover {
        background: rgba(255,255,255,0.09);
        color: #fff;
        transform: translateX(2px);
    }
    [data-sidebar="menu-button"]:hover > svg:first-child { color: #D4F34A; }

    [data-sidebar="menu-button"][data-active="true"],
    [data-sidebar="menu-button"][data-active="true"]:hover {
        background: #D4F34A;
        color: #0D3B2E;
        transform: none;
        box-shadow: 0 10px 24px -12px rgba(229,251,110,0.7);
    }
    [data-sidebar="menu-button"][data-active="true"] > svg:first-child { color: #0D3B2E; }

    /* "switch side" card (Seller side / User side / Back to admin) */
    [data-sidebar="menu-button"].fl-switch {
        height: auto;
        min-height: 3.4rem;
        padding: 0.65rem 0.75rem;
        border-radius: 1rem;
        background: rgba(255,255,255,0.08);
        border: 1px solid rgba(229,251,110,0.4);
        color: #fff;
    }
    [data-sidebar="menu-button"].fl-switch:hover {
        background: rgba(255,255,255,0.14);
        border-color: rgba(229,251,110,0.7);
        transform: none;
    }
    [data-sidebar="menu-button"].fl-switch[data-active="true"],
    [data-sidebar="menu-button"].fl-switch[data-active="true"]:hover {
        background: rgba(255,255,255,0.14);
        color: #fff;
        box-shadow: none;
    }

    /* profile card */
    [data-sidebar="menu-button"].fl-profile {
        height: 3.4rem;
        padding-inline: 0.6rem 0.9rem;
        background: rgba(255,255,255,0.10);
        border: 1px solid rgba(255,255,255,0.10);
        backdrop-filter: blur(8px);
        color: #fff;
    }
    [data-sidebar="menu-button"].fl-profile:hover {
        background: rgba(255,255,255,0.16);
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

    /* collapsed switch card: just the lime icon tile */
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
    const adminMenu: NavItem[] = [...adminItems];
    const userSideMenu: NavItem[] = [
        ...memberItems,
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

            <Sidebar collapsible="icon" variant="inset">
                {/* decoration: lime glow + layered meadow waves (same as login page) */}
                <div className="pointer-events-none absolute -top-20 -left-16 h-56 w-56 rounded-full bg-[#D4F34A]/20 blur-3xl" aria-hidden="true" />
                <svg
                    className="pointer-events-none absolute right-0 bottom-0 left-0 h-44 w-full"
                    viewBox="0 0 300 180"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    <path d="M0 70C60 40 120 90 180 62S270 40 300 58V180H0Z" fill="#727E6E" opacity="0.35" />
                    <path d="M0 110C70 80 130 130 190 104S270 86 300 100V180H0Z" fill="#D4F34A" opacity="0.16" />
                    <path d="M0 146C80 120 140 160 200 140S270 126 300 138V180H0Z" fill="#D4F34A" opacity="0.10" />
                </svg>

                {/* brand */}
                <SidebarHeader className="relative z-10 px-4 pt-5 pb-3 group-data-[collapsible=icon]:px-2">
                    <Link href={homeHref} className="flex flex-col items-start gap-3 group-data-[collapsible=icon]:items-center" aria-label="FarmLinked">
                        <span className="hidden h-10 w-10 items-center justify-center rounded-full bg-[#D4F34A] text-sm font-bold text-[#0D3B2E] group-data-[collapsible=icon]:flex">
                            F
                        </span>
                        <Logo tone="light" className="group-data-[collapsible=icon]:hidden" />
                        {/* role badge */}
                        <span
                            className="flex items-center gap-2 rounded-full bg-[#D4F34A]/15 px-3 py-1.5 text-[11px] font-medium tracking-[0.16em] text-[#D4F34A] uppercase group-data-[collapsible=icon]:hidden"
                            style={{ fontFamily: MONO }}
                        >
                            <span className="h-2 w-2 rounded-full bg-[#D4F34A]" />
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
                                                className="block px-3.5 pb-1 text-[10.5px] font-medium tracking-[0.16em] text-white/60 uppercase group-data-[collapsible=icon]:hidden"
                                                style={{ fontFamily: MONO }}
                                            >
                                                {item.section}
                                            </span>
                                            <span className="mx-2 my-1 hidden h-px bg-white/15 group-data-[collapsible=icon]:block" aria-hidden="true" />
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
                                                            active ? 'bg-[#0D3B2E] text-[#D4F34A]' : 'bg-[#D4F34A] text-[#0D3B2E]'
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
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4F34A] text-[#0D3B2E]">
                                            <switchItem.icon className="!h-[1.15rem] !w-[1.15rem]" />
                                        </span>
                                        <span className="flex min-w-0 flex-col text-left group-data-[collapsible=icon]:hidden">
                                            <span className="truncate text-sm leading-tight font-bold">{switchItem.title}</span>
                                            {switchItem.hint && <span className="truncate text-[11.5px] font-medium text-white/65">{switchItem.hint}</span>}
                                        </span>
                                        <ChevronRight className="ml-auto !h-4 !w-4 shrink-0 text-[#D4F34A] group-data-[collapsible=icon]:hidden" />
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        )}

                        <SidebarMenuItem>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <SidebarMenuButton tooltip="Profile" className="fl-profile group">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#D4F34A] text-sm font-bold text-[#0D3B2E]">
                                            {props.auth?.user?.avatar ? <img src={props.auth.user.avatar} alt="" className="h-full w-full object-cover" /> : initial}
                                        </span>
                                        <span className="font-semibold group-data-[collapsible=icon]:hidden">Profile</span>
                                        <ChevronUp className="ml-auto !h-4 !w-4 text-white/70 transition-transform group-data-[state=closed]:rotate-180 group-data-[collapsible=icon]:hidden" />
                                    </SidebarMenuButton>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent side="top" align="start" className="w-56 rounded-2xl border-[rgba(17,17,17,0.08)] bg-white p-1.5 shadow-xl">
                                    <DropdownMenuItem asChild className="rounded-xl text-[#0D3B2E] focus:bg-[#D4F34A]/50 focus:text-[#0D3B2E]">
                                        <Link href="/settings/profile" className="flex w-full items-center gap-2">
                                            <Settings className="h-4 w-4" />
                                            Settings
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem asChild className="rounded-xl text-[#0D3B2E] focus:bg-[#D4F34A]/50 focus:text-[#0D3B2E]">
                                        <Link method="post" href="/logout" as="button" className="flex w-full items-center gap-2">
                                            <LogOut className="h-4 w-4" />
                                            Log out
                                        </Link>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarFooter>
            </Sidebar>
        </>
    );
}