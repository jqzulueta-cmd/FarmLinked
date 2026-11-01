import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { Link, usePage } from '@inertiajs/react';
import {
    Archive,
    CheckCircle,
    ChevronUp,
    CreditCard,
    FileText,
    History,
    Home,
    LayoutGrid,
    LogOut,
    MessageSquare,
    RotateCcw,
    Settings,
    ShoppingCart,
    SquareCheckBig,
    Star,
    TrendingUp,
    Truck,
    Users,
    type LucideIcon,
} from 'lucide-react';


const LOGO = '/images/logo.png';
const MONO = "'DM Mono', ui-monospace, monospace";

type NavItem = {
    title: string;
    href: string;
    icon: LucideIcon;
    badge?: number;
    gapBefore?: boolean;
};

/* FarmLinked sidebar: same deep-green + lime language as the landing and
   login pages. Variables are set on the root so the inset wrapper, the
   desktop sidebar and the mobile sheet all pick them up. */
const sidebarTheme = `
    html:root, html.dark {
        --sidebar: #004839;
        --sidebar-foreground: #FFFFFF;
        --sidebar-primary: #E5FB6E;
        --sidebar-primary-foreground: #004839;
        --sidebar-accent: rgba(255,255,255,0.08);
        --sidebar-accent-foreground: #FFFFFF;
        --sidebar-border: rgba(255,255,255,0.10);
        --sidebar-ring: #E5FB6E;
    }

    [data-sidebar="sidebar"] {
        position: relative;
        overflow: hidden;
        background: linear-gradient(170deg, #00503f 0%, #004839 45%, #003a2e 100%);
        font-family: 'Figtree', system-ui, sans-serif;
        color: #fff;
    }

    /* hide the scrollbar (the list still scrolls on very short screens) */
    [data-sidebar="content"] {
        scrollbar-width: none;
        -ms-overflow-style: none;
    }
    [data-sidebar="content"]::-webkit-scrollbar { display: none; }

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
    [data-sidebar="menu-button"]:hover > svg:first-child { color: #E5FB6E; }

    [data-sidebar="menu-button"][data-active="true"],
    [data-sidebar="menu-button"][data-active="true"]:hover {
        background: #E5FB6E;
        color: #004839;
        transform: none;
        box-shadow: 0 10px 24px -12px rgba(229,251,110,0.7);
    }
    [data-sidebar="menu-button"][data-active="true"] > svg:first-child { color: #004839; }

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

    /* collapsed to icons */
    [data-collapsible="icon"] [data-sidebar="menu-button"] {
        width: 2.6rem;
        height: 2.6rem;
        padding: 0;
        justify-content: center;
    }

    @media (prefers-reduced-motion: reduce) {
        [data-sidebar="menu-button"] { transition: none; }
        [data-sidebar="menu-button"]:hover { transform: none; }
    }
`;

/* Admin menu: shown only when the logged-in user has role = admin */
const adminItems: NavItem[] = [
    { title: 'Dashboard', href: '/admin', icon: LayoutGrid },
    { title: 'Users', href: '/admin/users', icon: Users },
    { title: 'Approvals', href: '/admin/approvals', icon: CheckCircle },
    { title: 'Login Activity', href: '/admin/login-activity', icon: History },
    { title: 'Billings', href: '/admin/billings', icon: CreditCard },
    { title: 'Reviews', href: '/admin/reviews', icon: Star },
];

export function AppSidebar() {
    const page = usePage();
    const props = page.props as { unreadMessages?: number; auth?: { user?: { name?: string; role?: string } } };
    const unread = Number(props.unreadMessages ?? 0);
    const initial = (props.auth?.user?.name ?? 'F').trim().charAt(0).toUpperCase();
    const isAdmin = props.auth?.user?.role === 'admin';

    const memberItems: NavItem[] = [
        { title: 'Home', href: '/dashboard', icon: Home },
        { title: 'Upcoming Harvests', href: '/upcoming-harvests', icon: Archive },
        { title: 'Farmers', href: '/farmers', icon: Users },
        { title: 'Market Prices', href: '/market-prices', icon: TrendingUp },
        { title: 'My Pre-orders', href: '/pre-orders', icon: SquareCheckBig },
        { title: 'My Cart', href: '/cart', icon: ShoppingCart },
        { title: 'Orders & Receipts', href: '/orders', icon: FileText, gapBefore: true },
        { title: 'Delivery Tracking', href: '/delivery-tracking', icon: Truck },
        { title: 'Cancellations & Refunds', href: '/cancellations-refunds', icon: RotateCcw },
        { title: 'Messages', href: '/messages', icon: MessageSquare, badge: unread },
    ];

    const items = isAdmin ? adminItems : memberItems;
    const homeHref = isAdmin ? '/admin' : '/dashboard';

    const isActive = (href: string) => (href === '/dashboard' || href === '/admin' ? page.url === href : page.url.startsWith(href));

    return (
        <>
            <style>{sidebarTheme}</style>

            <Sidebar collapsible="icon" variant="inset">
                {/* decoration: lime glow + layered meadow waves (same as login page) */}
                <div className="pointer-events-none absolute -top-20 -left-16 h-56 w-56 rounded-full bg-[#E5FB6E]/20 blur-3xl" aria-hidden="true" />
                <svg
                    className="pointer-events-none absolute right-0 bottom-0 left-0 h-44 w-full"
                    viewBox="0 0 300 180"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    <path d="M0 70C60 40 120 90 180 62S270 40 300 58V180H0Z" fill="#727E6E" opacity="0.35" />
                    <path d="M0 110C70 80 130 130 190 104S270 86 300 100V180H0Z" fill="#E5FB6E" opacity="0.16" />
                    <path d="M0 146C80 120 140 160 200 140S270 126 300 138V180H0Z" fill="#E5FB6E" opacity="0.10" />
                </svg>

                {/* brand */}
                <SidebarHeader className="relative z-10 px-4 pt-5 pb-3">
                    <Link href={homeHref} className="flex flex-col items-start gap-2.5 group-data-[collapsible=icon]:items-center" aria-label="FarmLinked">
                        <span className="hidden h-10 w-10 items-center justify-center rounded-full bg-[#E5FB6E] text-sm font-bold text-[#004839] group-data-[collapsible=icon]:flex">
                            F
                        </span>
                        <span className="flex items-center rounded-full bg-white px-4 py-2 shadow-lg group-data-[collapsible=icon]:hidden">
                            <img src={LOGO} alt="FarmLinked" className="h-5 w-auto" />
                        </span>
                        <span
                            className="flex items-center gap-2 text-[10px] font-medium tracking-[0.2em] text-[#E5FB6E] uppercase group-data-[collapsible=icon]:hidden"
                            style={{ fontFamily: MONO }}
                        >
                            <span className="h-1.5 w-1.5 rounded-full bg-[#E5FB6E]" />
                            {isAdmin ? 'Admin' : 'Member'}
                        </span>
                    </Link>
                </SidebarHeader>

                {/* navigation */}
                <SidebarContent className="relative z-10 px-3 py-2">
                    <SidebarMenu className="gap-1">
                        {items.map((item) => {
                            const active = isActive(item.href);
                            return (
                                <SidebarMenuItem key={item.title} className={item.gapBefore ? 'mt-3' : ''}>
                                    <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                                        <Link href={item.href} prefetch>
                                            <item.icon />
                                            <span className="truncate">{item.title}</span>
                                            {!!item.badge && item.badge > 0 ? (
                                                <span
                                                    className={`ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold group-data-[collapsible=icon]:hidden ${
                                                        active ? 'bg-[#004839] text-[#E5FB6E]' : 'bg-[#E5FB6E] text-[#004839]'
                                                    }`}
                                                >
                                                    {item.badge}
                                                </span>
                                            ) : (
                                                active && <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[#004839] group-data-[collapsible=icon]:hidden" />
                                            )}
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarContent>

                {/* profile */}
                <SidebarFooter className="relative z-10 px-3 pt-2 pb-4">
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <SidebarMenuButton tooltip="Profile" className="fl-profile group">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5FB6E] text-sm font-bold text-[#004839]">
                                            {initial}
                                        </span>
                                        <span className="font-semibold">Profile</span>
                                        <ChevronUp className="ml-auto !h-4 !w-4 text-white/70 transition-transform group-data-[state=closed]:rotate-180 group-data-[collapsible=icon]:hidden" />
                                    </SidebarMenuButton>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent side="top" align="start" className="w-56 rounded-2xl border-[rgba(17,17,17,0.08)] p-1.5 shadow-xl">
                                    <DropdownMenuItem asChild className="rounded-xl text-[#004839] focus:bg-[#E5FB6E]/50 focus:text-[#004839]">
                                        <Link href="/settings/profile" className="flex w-full items-center gap-2">
                                            <Settings className="h-4 w-4" />
                                            Settings
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem asChild className="rounded-xl text-[#004839] focus:bg-[#E5FB6E]/50 focus:text-[#004839]">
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