import AppearanceToggleDropdown from '@/components/appearance-dropdown';
import Logo from '@/components/logo';
import ProductPlaceholder from '@/components/product-placeholder';
import { GrowBar, Reveal, ScrollLine } from '@/components/reveal';
import { unitLabel } from '@/lib/units';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUpRight,
    BadgeCheck,
    Bell,
    CalendarDays,
    Check,
    CheckCheck,
    Handshake,
    IdCard,
    LayoutDashboard,
    Leaf,
    Lock,
    Menu,
    MessagesSquare,
    PlayCircle,
    Receipt,
    ShieldCheck,
    ShoppingBasket,
    Store,
    Tags,
    Tractor,
    Truck,
    Upload,
    UserRound,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

type Crop = { id: number; name: string; category: string | null; price: number; unit: string; stock: number; reserved: number; weeks: number | null; farmer: string | null; photo: string | null };

const BRAND = 'FarmLinked';
const head = { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" };
const body = { fontFamily: "'Manrope', system-ui, sans-serif" };
const label = { fontFamily: "'Space Grotesk', ui-monospace, monospace" };

const NAV = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About' },
    { id: 'features', label: 'Features' },
    { id: 'how', label: 'How it works' },
    { id: 'pre-orders', label: 'Harvests' },
    { id: 'roles', label: 'For farmers' },
];

// shown only until real farmers have posted crops
const SAMPLE_CROPS: Crop[] = [
    { id: 0, name: 'Kalabasa', category: 'Vegetables', price: 22, unit: 'kg', stock: 3500, reserved: 65, weeks: 6, farmer: 'Gapan, Nueva Ecija', photo: '/images/harvest.jpg' },
    { id: 0, name: 'Native Baboy', category: 'Meat and Poultry', price: 190, unit: 'kg', stock: 12, reserved: 40, weeks: 12, farmer: 'Tarlac', photo: '/images/meat.jpg' },
    { id: 0, name: 'Mangga at dalandan', category: 'Fruits', price: 85, unit: 'kg', stock: 2000, reserved: 60, weeks: 4, farmer: 'Zambales', photo: '/images/prutas.jpg' },
    { id: 0, name: 'Wombok at carrots', category: 'Vegetables', price: 35, unit: 'kg', stock: 1800, reserved: 85, weeks: 3, farmer: 'Benguet', photo: '/images/gulay.jpg' },
];

// Palette from the Stitch design: forest green + sprout lime on a soft green canvas.
const cardLift = 'transition-all duration-300 hover:-translate-y-[3px] hover:shadow-[0_16px_36px_-6px_rgba(13,59,46,0.12)]';
const cardBase = 'rounded-2xl border border-[#E2E8DF] bg-white shadow-[0_8px_30px_-4px_rgba(13,59,46,0.06)]';

function Tag({ children, center = false }: { children: ReactNode; center?: boolean }) {
    return (
        <p className={`mb-3 flex items-center gap-2 text-[11px] font-bold tracking-[0.1em] text-[#556500] uppercase ${center ? 'justify-center' : ''}`} style={label}>
            <span className="h-2 w-2 rounded-full bg-[#556500]" />
            {children}
        </p>
    );
}

const themeToggle = 'rounded-full text-[#0D3B2E] ring-1 ring-[#0D3B2E]/15 [&_button]:rounded-full [&_button]:hover:bg-[#0D3B2E]/5 dark:text-white dark:ring-white/15 dark:[&_button]:hover:bg-white/10 dark:[&_button]:hover:text-white';
const menuLink = 'block rounded-lg px-3 py-3 text-sm font-semibold text-[#0D3B2E] hover:bg-[#0D3B2E]/5 dark:text-white/90 dark:hover:bg-white/10';

function LimeButton({ href, children }: { href: string; children: ReactNode }) {
    return (
        <Link
            href={href}
            className="group inline-flex items-center gap-2 rounded-full bg-[#22C55E] px-7 py-3.5 text-xs font-bold tracking-[0.08em] text-[#0D3B2E] uppercase shadow-[0_10px_25px_rgba(209,240,71,0.25)] transition-all hover:scale-[1.03] active:scale-[0.98]"
            style={label}
        >
            {children}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
    );
}

const features = [
    { icon: Tractor, title: 'Upcoming Harvests', text: 'See what nearby farmers are growing, when it will be ready and how much is left, before the crop is even picked.', foot: 'Live harvest list' },
    { icon: Tags, title: 'Pre-orders & Fair Prices', text: 'Reserve a quantity and pay the price the farmer set. No middleman markup and no market-day surprises.', foot: 'Farmer-set prices' },
    { icon: MessagesSquare, title: 'Connect & Message', text: 'Chat with a farmer about harvest dates, packing and pickup before you order, and get notified when they reply.', foot: 'Built-in chat' },
    { icon: Receipt, title: 'Orders & Receipts', text: 'Track every seller in your order from accepted to ready, then print or save an itemized receipt.', foot: 'Printable receipts' },
    { icon: ShieldCheck, title: 'Verified Sellers Only', text: 'Farmers send a valid ID and their farm details. An admin reviews each application before they can sell.', foot: 'Admin-approved farmers' },
    { icon: LayoutDashboard, title: 'Farmer Dashboard', text: 'Post products with photos, accept orders, set your pickup point on a map and watch your earnings in one place.', foot: 'Products, orders, earnings' },
];

const steps = [
    {
        n: 1,
        tag: 'Universal access',
        icon: UserRound, screen: 'Log in',
        title: 'Register or log in',
        text: 'Everyone starts as a member. Create an account to reach the shop, farmers and upcoming harvests.',
        art: (
            <div className="space-y-2">
                <span className="text-[11px] font-bold tracking-wider text-[#5A6B62] uppercase" style={label}>Fast access</span>
                <div className="flex h-10 items-center rounded-lg bg-[#EDF6EF] px-3 text-xs text-[#414845]">juan@farmcoop.ph</div>
                <div className="flex h-10 items-center rounded-lg bg-[#EDF6EF] px-3 text-xs text-[#414845]">••••••••••••</div>
                <div className="rounded-lg bg-[#22C55E] py-2.5 text-center text-[11px] font-bold tracking-wider text-[#0D3B2E] uppercase" style={label}>Log in / Register</div>
            </div>
        ),
    },
    {
        n: 2,
        tag: 'Discovery',
        icon: ShoppingBasket, screen: 'Shop',
        title: 'Browse crops and farmers',
        text: 'Filter by category, check harvest dates, message a farmer and order for delivery or pickup.',
        art: (
            <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between border-b border-[#E7F0E9] pb-2">
                    <span className="text-sm font-bold text-[#0D3B2E]" style={head}>Member area</span>
                    <span className="rounded bg-[#E7F0E9] px-2 py-0.5 text-[#5A6B62]">Shop</span>
                </div>
                {['Upcoming harvests', 'Farmers to connect with', 'My orders & receipts'].map((t, i) => (
                    <div key={t} className={`flex items-center justify-between rounded-md p-2 ${i === 0 ? 'bg-[#EDF6EF] font-semibold text-[#0D3B2E]' : 'text-[#414845]'}`}>
                        {t}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                ))}
            </div>
        ),
    },
    {
        n: 3,
        tag: 'Grower certification',
        icon: IdCard, screen: 'Apply to sell',
        title: 'Apply to sell',
        text: 'Click Sell, add your farm name, address and crops, and upload a valid ID. It stays private to admins.',
        art: (
            <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2">
                    <IdCard className="h-5 w-5 text-[#556500]" aria-hidden="true" />
                    <span className="text-sm font-bold text-[#0D3B2E]" style={head}>Farmer application</span>
                </div>
                <div className="flex justify-between rounded bg-[#EDF6EF] p-2"><span className="text-[#5A6B62]">Farm</span><span className="font-medium text-[#0D3B2E]">Gapan City, Nueva Ecija</span></div>
                <div className="flex justify-between rounded bg-[#EDF6EF] p-2"><span className="text-[#5A6B62]">Crops</span><span className="font-medium text-[#0D3B2E]">Kalabasa, corn, palay</span></div>
                <div className="flex items-center justify-center gap-1.5 rounded border border-dashed border-[#C0C8C3] p-2 text-[#556500]"><Upload className="h-4 w-4" aria-hidden="true" />Valid ID attached</div>
            </div>
        ),
    },
    {
        n: 4,
        tag: 'Manual review',
        icon: ShieldCheck, screen: 'Seller requests',
        title: 'Admin reviews it',
        text: 'An admin checks your details. Only verified farmers get the seller dashboard and can post products.',
        art: (
            <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold tracking-wider text-[#5A6B62] uppercase" style={label}>Admin screening</span>
                    <span className="inline-flex items-center gap-1 rounded bg-[#22C55E] px-2 py-0.5 text-[11px] font-bold text-[#0D3B2E]"><CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />Verified</span>
                </div>
                <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0D3B2E] font-bold text-white">JD</span>
                    <div>
                        <p className="text-sm font-bold text-[#0D3B2E]">Juan D. · Gapan</p>
                        <p className="text-[#5A6B62]">Farm details and ID checked</p>
                    </div>
                </div>
            </div>
        ),
    },
    {
        n: 5,
        tag: 'Start selling',
        icon: Store, screen: 'Seller dashboard',
        title: 'Get approved and sell',
        text: 'Post your crops, accept orders, set a pickup point and get paid the moment a buyer pays online.',
        art: (
            <div className="space-y-3 rounded-xl bg-[#0D3B2E] p-4 text-white">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold tracking-wider text-[#22C55E] uppercase" style={label}>Seller dashboard active</span>
                    <Store className="h-5 w-5 text-[#22C55E]" aria-hidden="true" />
                </div>
                <p className="text-sm font-bold">You are approved to sell!</p>
                <div className="flex items-center justify-between rounded-lg bg-white/10 p-2.5 text-xs">
                    <span>New order</span>
                    <span className="font-bold text-[#22C55E]">₱570 paid to you</span>
                </div>
                <div className="rounded-lg bg-[#22C55E] py-2 text-center text-[11px] font-bold tracking-wider text-[#0D3B2E] uppercase" style={label}>Go to seller dashboard</div>
            </div>
        ),
    },
];

type Step = (typeof steps)[number];

// device bezels: black glass with a silver aluminium edge, the same in both themes (dark.css leaves these hexes alone)
const bezel = 'bg-[#0A0A0B] ring-2 ring-[#C9CDD2]';
const PHONE_TABS = [
    { icon: ShoppingBasket, name: 'Shop' },
    { icon: CalendarDays, name: 'Harvests' },
    { icon: Receipt, name: 'Orders' },
    { icon: UserRound, name: 'Profile' },
];
const PHONE_TAB_FOR_STEP = [3, 0, -1, -1, -1]; // -1: the middle Sell button is the place

/** Phones: each step carries its own screen in a phone frame, right under the text. */
function PhoneScreen({ s, i }: { s: Step; i: number }) {
    const tab = PHONE_TAB_FOR_STEP[i];
    const tabItem = (t: (typeof PHONE_TABS)[number], n: number) => (
        <span key={t.name} className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] ${n === tab ? 'bg-[#DCFCE7] font-bold text-[#15803D]' : 'text-[#5A6B62]'}`}>
            <t.icon className="h-4 w-4" />
            {t.name}
        </span>
    );
    return (
        <div className={`relative mx-auto w-full max-w-[300px] rounded-[44px] ${bezel} p-2.5 shadow-[0_30px_60px_-20px_rgba(13,59,46,0.5)]`} aria-hidden="true">
            <div className="relative flex min-h-[520px] flex-col overflow-hidden rounded-[36px] bg-[#F3FCF4]">
                <span className={`absolute top-2.5 left-1/2 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-[#0A0A0B]`} />
                <div className="flex items-center gap-2 bg-gradient-to-br from-[#16A34A] to-[#0D3B2E] px-5 pt-12 pb-5 text-white">
                    <span className="text-lg font-bold" style={head}>{s.screen}</span>
                    <span className="ml-auto flex size-7 items-center justify-center rounded-full ring-1 ring-white/40"><Bell className="h-3.5 w-3.5" /></span>
                    <span className="flex size-7 items-center justify-center rounded-full bg-white text-[11px] font-bold text-[#15803D]">JD</span>
                </div>
                <div className="-mt-2 flex-1 rounded-t-2xl bg-[#F3FCF4] p-4">
                    <div className={`p-4 ${cardBase}`}>{s.art}</div>
                </div>
                <div className="grid grid-cols-5 items-end border-t border-[#E2E8DF] bg-white px-2 pt-2 pb-5">
                    {PHONE_TABS.slice(0, 2).map(tabItem)}
                    <span className="mx-auto -mt-6 flex size-12 items-center justify-center rounded-full bg-[#22C55E] text-[#0D3B2E] shadow-[0_8px_18px_-4px_rgba(34,197,94,0.6)] ring-4 ring-white">
                        <Store className="h-5 w-5" />
                    </span>
                    {PHONE_TABS.slice(2).map((t, n) => tabItem(t, n + 2))}
                </div>
            </div>
        </div>
    );
}

/** Desktop: one laptop that stays in view. Its app sidebar lists the five screens and the active step is open. */
function LaptopScreen({ active }: { active: number }) {
    return (
        <div aria-hidden="true">
            <div className={`rounded-t-[22px] rounded-b-lg ${bezel} px-3 pt-3 pb-4 shadow-[0_40px_90px_-30px_rgba(13,59,46,0.6)]`}>
                <span className="mx-auto mb-2 block size-1.5 rounded-full bg-white/20" />
                <div className="flex h-[380px] overflow-hidden rounded-md bg-[#F3FCF4]">
                    <div className="w-44 shrink-0 border-r border-[#E2E8DF] bg-white p-3">
                        <div className="mb-4 flex items-center gap-2 px-1">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-[#0D3B2E] text-[#22C55E]"><Leaf className="h-4 w-4" /></span>
                            <span className="text-sm font-extrabold text-[#0D3B2E]" style={head}>Farm<span className="text-[#16A34A]">Linked</span></span>
                        </div>
                        {steps.map((s, i) => (
                            <div
                                key={s.n}
                                className={`mb-1 flex items-center gap-2 rounded-lg px-2 py-2 text-[11px] transition-colors duration-500 ${
                                    i === active ? 'bg-[#DCFCE7] font-bold text-[#15803D]' : 'text-[#414845]'
                                }`}
                            >
                                <s.icon className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{s.screen}</span>
                            </div>
                        ))}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-center gap-2 border-b border-[#E2E8DF] bg-white px-5 py-3">
                            <span className="text-sm font-bold text-[#0D3B2E]" style={head}>{steps[active].screen}</span>
                            <span className="ml-auto flex size-7 items-center justify-center rounded-full ring-1 ring-[#E2E8DF] text-[#5A6B62]"><Bell className="h-3.5 w-3.5" /></span>
                            <span className="flex size-7 items-center justify-center rounded-full bg-[#DCFCE7] text-[11px] font-bold text-[#15803D]">JD</span>
                        </div>
                        <div className="relative flex-1">
                            {steps.map((s, i) => (
                                <div
                                    key={s.n}
                                    className={`absolute inset-0 grid place-items-center p-6 transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${
                                        i === active ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
                                    }`}
                                >
                                    <div className={`w-full max-w-sm p-5 ${cardBase}`}>{s.art}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            {/* keyboard deck: a bit wider than the screen, with the thumb notch */}
            <div className="relative -mx-8 h-4 rounded-t-sm rounded-b-[20px] bg-gradient-to-b from-[#E4E6E9] via-[#C9CDD2] to-[#8E949B] shadow-[0_18px_30px_-12px_rgba(0,0,0,0.45)]">
                <span className="absolute top-0 left-1/2 h-1.5 w-24 -translate-x-1/2 rounded-b-lg bg-[#A3A9B0]" />
            </div>
        </div>
    );
}

/** Index of the step whose middle is nearest the reading line (45% down the screen). */
function useActiveStep(count: number) {
    const refs = useRef<(HTMLElement | null)[]>([]);
    const [active, setActive] = useState(0);

    useEffect(() => {
        let timer = 0;
        const update = () => {
            timer = 0;
            const line = window.innerHeight * 0.45;
            let best = 0;
            let gap = Infinity;
            refs.current.slice(0, count).forEach((el, i) => {
                if (!el) return;
                const r = el.getBoundingClientRect();
                const d = Math.abs(r.top + r.height / 2 - line);
                if (d < gap) [gap, best] = [d, i];
            });
            setActive(best);
        };
        const onScroll = () => {
            if (!timer) timer = window.setTimeout(update, 16);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (timer) clearTimeout(timer);
        };
    }, [count]);

    return { refs, active };
}

/**
 * "How it works" as a scroll story. Desktop: the steps scroll on the left while one laptop-style screen stays put on the right
 * and swaps to the active step. Phones: every step shows its own phone screen under its text.
 */
function HowSteps() {
    const { refs, active } = useActiveStep(steps.length);

    return (
        <div className="relative mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-20">
            <ol className="relative">
                <ScrollLine className="top-6 bottom-6 left-[23px] !w-0.5 rounded-full" />
                {steps.map((s, i) => {
                    const on = i === active;
                    return (
                        <li
                            key={s.n}
                            ref={(el) => {
                                refs.current[i] = el;
                            }}
                            aria-current={on ? 'step' : undefined}
                            className="relative grid grid-cols-[48px_minmax(0,1fr)] gap-x-5 pb-16 last:pb-0 lg:min-h-[64vh] lg:content-center lg:pb-0"
                        >
                            <span
                                className={`relative z-10 flex size-12 items-center justify-center rounded-2xl transition-all duration-500 motion-reduce:transition-none ${
                                    on ? 'bg-[#0D3B2E] text-[#22C55E] shadow-[0_10px_24px_-6px_rgba(13,59,46,0.5)] ring-4 ring-[#22C55E]/25' : 'bg-white text-[#5A6B62] ring-1 ring-[#E2E8DF]'
                                }`}
                            >
                                <s.icon className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div className={`min-w-0 transition-opacity duration-500 motion-reduce:transition-none ${on ? '' : 'lg:opacity-45'}`}>
                                <span className="text-[11px] font-bold tracking-wider text-[#556500] uppercase" style={label}>
                                    Step {String(s.n).padStart(2, '0')} · {s.tag}
                                </span>
                                <h3 className="mt-2 text-2xl leading-tight font-bold tracking-tight text-balance text-[#00241A] sm:text-[30px]" style={head}>{s.title}</h3>
                                <p className="mt-3 max-w-md text-[15px] leading-7 text-[#414845] sm:text-base">{s.text}</p>
                                <div className="mt-8 lg:hidden"><PhoneScreen s={s} i={i} /></div>
                            </div>
                        </li>
                    );
                })}
            </ol>

            {/* desktop: one screen that stays in view and follows the active step */}
            <div className="hidden lg:block" aria-hidden="true">
                <div className="sticky top-[calc(50vh-15rem)]">
                    <div className="absolute top-1/2 -left-10 flex -translate-y-1/2 flex-col gap-2">
                        {steps.map((s, i) => (
                            <span key={s.n} className={`h-8 w-1 rounded-full transition-colors duration-500 ${i <= active ? 'bg-[#0D3B2E] dark:bg-[#22C55E]' : 'bg-[#0D3B2E]/15 dark:bg-white/15'}`} />
                        ))}
                    </div>
                    <LaptopScreen active={active} />
                </div>
            </div>
        </div>
    );
}

const roles = [
    { name: 'Member (buyer)', icon: ShoppingBasket, text: 'Everyone starts here. Browse harvests and order from local farmers.', points: ['Browse upcoming harvests', 'Order at the farmer’s price', 'Message farmers directly', 'Track orders and print receipts'], cta: 'Register as member', featured: false },
    { name: 'Seller (farmer)', icon: Tractor, text: 'Real farmers who want to sell. Register first, then apply from your account.', points: ['Click Sell and submit your farm details', 'Upload a valid ID as proof', 'Get verified by the admin', 'Post crops and manage your orders'], cta: 'Register, then apply to sell', featured: true },
];

export default function Welcome({ crops = [] }: { crops?: Crop[] }) {
    const { auth } = usePage<SharedData>().props;
    const reg = () => route('register');
    const [menu, setMenu] = useState(false);
    const [active, setActive] = useState('home');
    const [filter, setFilter] = useState('All');

    const list = crops.length ? crops : SAMPLE_CROPS;
    const cats = ['All', ...Array.from(new Set(list.map((c) => c.category).filter(Boolean) as string[]))].slice(0, 6);
    const shown = list.filter((c) => filter === 'All' || c.category === filter).slice(0, 4);

    // highlight the nav link of the section you are in
    useEffect(() => {
        let t = 0;
        const update = () => {
            t = 0;
            let cur = 'home';
            for (const n of NAV) {
                const el = document.getElementById(n.id);
                if (el && el.getBoundingClientRect().top <= 140) cur = n.id;
            }
            setActive(cur);
        };
        const onScroll = () => {
            if (!t) t = window.setTimeout(update, 50);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => {
            window.removeEventListener('scroll', onScroll);
            if (t) clearTimeout(t);
        };
    }, []);

    return (
        <>
            <Head title="Sell your harvest before you plant it">
                <link rel="preconnect" href="https://fonts.bunny.net" />
                <link href="https://fonts.bunny.net/css?family=plus-jakarta-sans:600,700,800|manrope:400,500,600,700|space-grotesk:600,700" rel="stylesheet" />
            </Head>

            <div className="min-h-screen overflow-x-clip scroll-smooth bg-[#F3FCF4] text-[#151D19]" style={body}>
                {/* ============ HEADER ============ */}
                <header className="fixed top-0 right-0 left-0 z-50 border-b border-[#0D3B2E]/10 bg-white/80 backdrop-blur-md dark:border-white/10 dark:bg-[#0a1914]/75">
                    <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3.5 sm:px-6 lg:px-8">
                        <Link href="/" aria-label={BRAND}>
                            <Logo />
                        </Link>

                        <nav className="hidden items-center gap-6 text-xs font-semibold tracking-wider uppercase xl:flex" style={label} aria-label="Sections">
                            {NAV.map((n) => (
                                <a key={n.id} href={`#${n.id}`} className={`transition-colors ${active === n.id ? 'font-bold text-[#16A34A] dark:text-[#22C55E]' : 'text-[#0D3B2E]/70 hover:text-[#0D3B2E] dark:text-white/80 dark:hover:text-white'}`}>
                                    {n.label}
                                </a>
                            ))}
                        </nav>

                        <div className="flex items-center gap-2 sm:gap-4">
                            <AppearanceToggleDropdown className={`${themeToggle} max-[419px]:hidden`} />
                            {auth.user ? (
                                <Link href={route('dashboard')} className="inline-flex items-center gap-1.5 rounded-full bg-[#22C55E] px-3 py-2 text-xs font-bold tracking-wider text-[#0D3B2E] uppercase sm:px-5" style={label}>
                                    Dashboard <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </Link>
                            ) : (
                                <>
                                    <Link href={route('login')} className="hidden text-xs font-semibold tracking-wider text-[#0D3B2E]/70 uppercase transition-colors hover:text-[#0D3B2E] sm:inline-flex dark:text-white/80 dark:hover:text-white" style={label}>
                                        Log in
                                    </Link>
                                    <Link
                                        href={reg()}
                                        className="inline-flex items-center gap-1.5 rounded-full bg-[#22C55E] px-3 py-2 text-xs font-bold tracking-wider text-[#0D3B2E] uppercase sm:px-5 shadow-[0_4px_16px_rgba(209,240,71,0.35)] transition-transform hover:scale-[1.03]"
                                        style={label}
                                    >
                                        Register <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                    </Link>
                                </>
                            )}
                            <button type="button" onClick={() => setMenu((m) => !m)} aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} className="flex h-10 w-10 items-center justify-center rounded-full border border-[#0D3B2E]/15 text-[#0D3B2E] xl:hidden dark:border-white/15 dark:text-white">
                                {menu ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
                            </button>
                        </div>
                    </div>

                    {menu && (
                        <nav className="border-t border-[#0D3B2E]/10 bg-white/95 px-4 py-3 xl:hidden dark:border-white/10 dark:bg-[#0a1914]/95" aria-label="Sections">
                            {NAV.map((n) => (
                                <a key={n.id} href={`#${n.id}`} onClick={() => setMenu(false)} className={menuLink}>
                                    {n.label}
                                </a>
                            ))}
                            {!auth.user && (
                                <Link href={route('login')} className={menuLink}>
                                    Log in
                                </Link>
                            )}
                            {/* very narrow phones: the header has no room for the theme switch, so it lives here */}
                            <div className="flex items-center justify-between px-3 py-1 text-sm font-semibold text-[#0D3B2E] min-[420px]:hidden dark:text-white/90">
                                Theme
                                <AppearanceToggleDropdown className={themeToggle} />
                            </div>
                        </nav>
                    )}
                </header>

                <main>
                    {/* ============ HERO ============ */}
                    <section id="home" className="relative overflow-hidden bg-white px-6 pt-36 pb-20 text-[#00241A] lg:px-8 lg:pb-28 dark:bg-[#00241A] dark:text-white">
                        <div className="pointer-events-none absolute -top-32 -right-24 h-96 w-96 rounded-full bg-[#22C55E]/10 blur-3xl dark:bg-[#22C55E]/20" aria-hidden="true" />
                        <div className="pointer-events-none absolute -bottom-24 -left-20 h-80 w-80 rounded-full bg-[#A3D0BE]/10 blur-3xl dark:bg-[#A3D0BE]/15" aria-hidden="true" />

                        <div className="relative z-10 mx-auto max-w-[1320px]">
                            <Reveal className="mb-5 flex justify-center">
                                <div className="inline-flex items-center gap-2 rounded-full border border-[#0D3B2E]/10 bg-white/70 px-4 py-1.5 backdrop-blur-md dark:border-white/10 dark:bg-white/10">
                                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#22C55E]" />
                                    <span className="text-[11px] font-bold tracking-wider text-[#15803D] uppercase dark:text-[#22C55E]" style={label}>Direct farm-to-market</span>
                                    <span className="text-xs text-[#0D3B2E]/30 dark:text-white/40">|</span>
                                    <span className="text-xs text-[#0D3B2E] dark:text-[#EDF6EF]">Fewer middlemen</span>
                                </div>
                            </Reveal>

                            <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 text-center">
                                <Reveal delay={80}>
                                    <h1 className="max-w-3xl text-[40px] leading-[1.1] font-extrabold tracking-tight text-balance sm:text-6xl" style={head}>
                                        Sell the harvest <br className="hidden sm:inline" />
                                        {/* phones: the phrase is wider than the screen, so it wraps inline and skips the underline */}
                                        <span className="relative text-[#16A34A] sm:inline-block dark:text-[#22C55E]">
                                            before you plant it.
                                            <svg className="absolute -bottom-2 left-0 hidden h-3 w-full text-[#16A34A]/60 sm:block dark:text-[#22C55E]/60" fill="none" viewBox="0 0 280 12" aria-hidden="true">
                                                <path className="fl-draw" d="M3 9C60 3 200 2 277 8" stroke="currentColor" strokeLinecap="round" strokeWidth="4" />
                                            </svg>
                                        </span>
                                    </h1>
                                </Reveal>
                                <Reveal delay={160}>
                                    <p className="max-w-2xl text-lg leading-7 text-[#414845] dark:text-[#E1EAE3]/90">
                                        Local Filipino farmers post what they will grow. Buyers reserve it and agree on the price in advance, so crops do not go to waste and farmers are not squeezed on price.
                                    </p>
                                </Reveal>
                                <Reveal delay={240} className="flex flex-wrap items-center justify-center gap-3 pt-1">
                                    <LimeButton href={reg()}>Get started</LimeButton>
                                    <a href="#how" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-xs font-bold tracking-[0.08em] text-[#0D3B2E] uppercase shadow-sm ring-1 ring-[#0D3B2E]/10 backdrop-blur-md transition-all hover:bg-[#F3FCF4] dark:bg-white/10 dark:text-white dark:shadow-none dark:ring-0 dark:hover:bg-white/20" style={label}>
                                        <PlayCircle className="h-4 w-4" aria-hidden="true" /> How it works
                                    </a>
                                </Reveal>
                                <Reveal delay={320} className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-3 text-[13px] font-medium text-[#414845] dark:text-[#EDF6EF]/90">
                                    <span className="inline-flex items-center gap-1.5"><BadgeCheck className="h-5 w-5 text-[#22C55E]" aria-hidden="true" /> Admin-vetted local farmers</span>
                                    <span className="inline-flex items-center gap-1.5"><Lock className="h-5 w-5 text-[#22C55E]" aria-hidden="true" /> Secure online payment</span>
                                    <span className="inline-flex items-center gap-1.5"><Truck className="h-5 w-5 text-[#22C55E]" aria-hidden="true" /> Pickup or delivery</span>
                                </Reveal>
                            </div>
                        </div>
                    </section>

                    {/* ============ ABOUT / BENTO ============ */}
                    <section id="about" className="px-6 py-20 lg:px-8">
                        <div className="mx-auto max-w-[1320px]">
                            <Reveal className="mb-10 max-w-3xl">
                                <Tag>About FarmLinked</Tag>
                                <h2 className="text-[28px] leading-9 font-bold tracking-tight text-[#00241A] sm:text-[40px] sm:leading-[48px]" style={head}>
                                    A farm-to-market platform for fairer prices and harvests that reach the table instead of going to waste.
                                </h2>
                            </Reveal>

                            <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-12 lg:gap-6">
                                <Reveal className="group relative flex min-h-[440px] flex-col justify-end overflow-hidden rounded-2xl bg-[#0D3B2E] p-6 shadow-sm md:col-span-5 lg:p-8">
                                    <img src="/images/buhat.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#00241A] via-[#00241A]/60 to-transparent" />
                                    <div className="relative z-10 flex flex-col gap-2">
                                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#22C55E] px-3 py-1 text-[11px] font-bold tracking-wider text-[#181E00] uppercase shadow-sm" style={label}>
                                            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified farmers only
                                        </span>
                                        <h3 className="text-[28px] leading-9 font-bold text-white" style={head}>Real farmers only</h3>
                                        <p className="text-[15px] leading-6 text-[#E1EAE3]">Every seller applies with a valid ID and their farm details. An admin reviews each application before they can post a single product.</p>
                                    </div>
                                </Reveal>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-7 lg:gap-6">
                                    <Reveal delay={100} className={`flex flex-col justify-between gap-4 rounded-2xl bg-[#22C55E] p-6 text-[#5A6B00] shadow-sm sm:col-span-2 lg:p-8 ${cardLift}`}>
                                        <div className="flex items-center justify-between">
                                            <span className="rounded-full bg-black/10 px-3 py-1 text-[11px] font-bold tracking-wider uppercase" style={label}>Pre-orders</span>
                                            <CalendarDays className="h-7 w-7 text-[#00241A]" aria-hidden="true" />
                                        </div>
                                        <div>
                                            <h3 className="mb-2 text-[28px] leading-9 font-extrabold text-[#00241A]" style={head}>Reserve early. Lock value.</h3>
                                            <p className="max-w-xl text-[15px] leading-6 text-[#3F4C00]">Buyers reserve a quantity before harvest. Farmers plan seeds, fertilizer and labor knowing the buyers and the price are already there.</p>
                                        </div>
                                        <GrowBar pct={72} fill="bg-[#00241A]" track="bg-[#00241A]/10" />
                                    </Reveal>

                                    <Reveal delay={180} className={`flex flex-col justify-between gap-4 p-6 ${cardBase} ${cardLift}`}>
                                        <div>
                                            <span className="mb-2 block text-[11px] font-bold tracking-wider text-[#5A6B62] uppercase" style={label}>Direct negotiation</span>
                                            <h4 className="mb-1 text-xl font-semibold text-[#00241A]" style={head}>Talk without proxies</h4>
                                            <p className="text-[13px] leading-5 text-[#414845]">Settle harvest dates, packing and pickup directly with the farmer.</p>
                                        </div>
                                        <div className="flex flex-col gap-2 rounded-xl bg-[#EDF6EF] p-3 text-[13px]">
                                            <div className="max-w-[85%] self-start rounded-lg bg-white p-2.5 shadow-sm">
                                                <span className="mb-0.5 block text-[11px] font-bold text-[#5A6B62]">Mang Juan · Farmer</span>
                                                Harvest is set for Nov 4. Sweetness is good.
                                            </div>
                                            <div className="max-w-[85%] self-end rounded-lg bg-[#00241A] p-2.5 text-white shadow-sm">Reserving 150 kg for our Manila bistro.</div>
                                        </div>
                                    </Reveal>

                                    <Reveal delay={260} className={`flex flex-col justify-between gap-4 rounded-2xl bg-[#0D3B2E] p-6 text-white shadow-sm ${cardLift}`}>
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-bold tracking-wider text-[#22C55E] uppercase" style={label}>Fewer middlemen</span>
                                            <Handshake className="h-7 w-7 text-[#22C55E]" aria-hidden="true" />
                                        </div>
                                        <div>
                                            <div className="mb-1 text-4xl leading-none font-black tracking-tight text-[#22C55E]" style={head}>Direct</div>
                                            <p className="text-[15px] leading-6 text-[#E1EAE3]">Skip the long chain of traders. One direct deal between the grower and the buyer.</p>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs font-semibold text-[#EDF6EF]">
                                            <Check className="h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" /> Payment held until you confirm receipt, refunds if something is wrong
                                        </div>
                                    </Reveal>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* ============ FEATURES ============ */}
                    <section id="features" className="bg-[#EDF6EF] px-6 py-20 lg:px-8">
                        <div className="mx-auto max-w-[1320px]">
                            <Reveal className="mx-auto mb-10 flex max-w-2xl flex-col items-center gap-2 text-center">
                                <Tag center>Features</Tag>
                                <h2 className="text-[28px] leading-9 font-bold tracking-tight text-[#00241A] sm:text-[40px] sm:leading-[48px]" style={head}>Everything a farm and its buyers need in one place</h2>
                                <p className="max-w-lg text-[15px] leading-6 text-[#414845]">Browse harvests, order, message farmers and follow your order from accepted to received.</p>
                                <div className="mt-2">
                                    <Link href={auth.user ? route('dashboard') : reg()} className="inline-flex items-center gap-2 rounded-full bg-[#00241A] px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase transition-colors hover:bg-[#0D3B2E]" style={label}>
                                        Explore the shop <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                    </Link>
                                </div>
                            </Reveal>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                                {features.map((f, i) => (
                                    <Reveal key={f.title} delay={(i % 3) * 90} className={`group flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm lg:p-8 ${cardLift}`}>
                                        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#22C55E] text-[#00241A] transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-110">
                                            <f.icon className="h-6 w-6" aria-hidden="true" />
                                        </span>
                                        <h3 className="text-xl font-semibold text-[#00241A]" style={head}>{f.title}</h3>
                                        <p className="text-[15px] leading-6 text-[#414845]">{f.text}</p>
                                        <p className="flex items-center gap-1 pt-1 text-xs font-bold text-[#556500]">
                                            {f.foot} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                                        </p>
                                    </Reveal>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* ============ HOW IT WORKS ============ */}
                    <section id="how" className="px-6 py-20 lg:px-8">
                        <div className="mx-auto max-w-[1320px]">
                            <Reveal className="mx-auto mb-12 flex max-w-2xl flex-col items-center gap-2 text-center">
                                <Tag center>Step by step</Tag>
                                <h2 className="text-[28px] leading-9 font-bold tracking-tight text-[#00241A] sm:text-[40px] sm:leading-[48px]" style={head}>From sign-up to your first sale</h2>
                                <p className="text-[15px] leading-6 text-[#414845]">Five simple steps. Anyone can buy, and only verified farmers get to sell.</p>
                            </Reveal>

                            <HowSteps />
                        </div>
                    </section>

                    {/* ============ OPEN FOR PRE-ORDER ============ */}
                    <section id="pre-orders" className="bg-[#EDF6EF] px-6 py-20 lg:px-8">
                        <div className="mx-auto max-w-[1320px]">
                            <Reveal className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                                <div>
                                    <Tag>{crops.length ? 'Fresh from our farmers' : 'Sample listings'}</Tag>
                                    <h2 className="text-[28px] leading-9 font-bold tracking-tight text-[#00241A] sm:text-[40px] sm:leading-[48px]" style={head}>Open for pre-order</h2>
                                    <p className="max-w-lg text-[15px] leading-6 text-[#414845]">
                                        {crops.length ? 'Live listings from verified farmers. Reserve yours before it sells out.' : 'Examples of how a crop looks before harvest. Real listings appear here once verified farmers post them.'}
                                    </p>
                                </div>
                                {/* phones: one swipeable row instead of chips wrapping onto three lines */}
                                <div className="-mx-6 flex items-center gap-2 overflow-x-auto px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:flex-wrap md:justify-end md:overflow-visible md:px-0" role="group" aria-label="Filter crops">
                                    {cats.map((c) => (
                                        <button
                                            key={c}
                                            type="button"
                                            aria-pressed={filter === c}
                                            onClick={() => setFilter(c)}
                                            className={`shrink-0 rounded-full px-4 py-2 text-[11px] font-bold tracking-wider whitespace-nowrap uppercase transition-colors ${filter === c ? 'bg-[#00241A] text-white' : 'bg-[#E7F0E9] text-[#151D19] hover:bg-[#DCE5DE]'}`}
                                            style={label}
                                        >
                                            {c}
                                        </button>
                                    ))}
                                </div>
                            </Reveal>

                            {/* phones and tablets: a snap slider with the next card peeking in; desktop: the 4-column grid */}
                            <div className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 lg:pb-0" aria-label="Crops open for pre-order">
                                {shown.length === 0 && <p className="w-full rounded-2xl bg-white p-8 text-center text-sm text-[#414845]">No crops in this category yet.</p>}
                                {shown.map((o, i) => (
                                    <Reveal key={`${filter}-${o.id}-${o.name}`} delay={i * 90} className={`group flex w-[82%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl bg-white shadow-sm sm:w-[46%] lg:w-auto ${cardLift}`}>
                                        <div className="relative h-56 w-full overflow-hidden bg-[#E6EFE1]">
                                            {o.photo ? (
                                                <img src={o.photo} alt={o.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                                            ) : (
                                                <ProductPlaceholder category={o.category} />
                                            )}
                                            <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-[#00241A] shadow-sm backdrop-blur-md">
                                                <span className="h-1.5 w-1.5 rounded-full bg-[#556500]" />
                                                {o.weeks ? `Harvest in ${o.weeks} wks` : 'Ready now'}
                                            </span>
                                            <span className="absolute right-3 bottom-3 rounded-full bg-[#00241A] px-2.5 py-1 text-[11px] font-bold text-white" style={label}>
                                                ₱{o.price.toLocaleString()} / {unitLabel(o.unit)}
                                            </span>
                                        </div>
                                        <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                                            <div>
                                                <div className="mb-1 flex items-center justify-between gap-2 text-xs text-[#5A6B62]">
                                                    <span className="truncate">{o.farmer ?? 'Local farmer'}</span>
                                                    <span className="shrink-0 font-bold text-[#556500]">{o.category}</span>
                                                </div>
                                                <h3 className="text-xl font-semibold text-[#00241A]" style={head}>{o.name}</h3>
                                            </div>
                                            <div>
                                                <div className="mb-1.5 flex items-center justify-between text-xs font-bold" style={label}>
                                                    <span className="text-[#00241A]">{o.reserved}% reserved</span>
                                                    <span className="text-[#5A6B62]">{o.stock.toLocaleString()} {unitLabel(o.unit)} left</span>
                                                </div>
                                                <GrowBar pct={Math.max(o.reserved, 3)} />
                                                <Link
                                                    href={o.id ? (auth.user ? `/products/${o.id}` : route('login')) : reg()}
                                                    className="mt-4 flex items-center justify-center gap-1.5 rounded-xl bg-[#EDF6EF] py-2.5 text-[11px] font-bold tracking-wider text-[#151D19] uppercase transition-colors hover:bg-[#22C55E] hover:text-[#5A6B00]"
                                                    style={label}
                                                >
                                                    Pre-order <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
                                                </Link>
                                            </div>
                                        </div>
                                    </Reveal>
                                ))}
                            </div>

                            <Reveal className="mt-8 text-center">
                                <Link href={auth.user ? route('dashboard') : route('login')} className="inline-flex items-center gap-2 rounded-full bg-[#00241A] px-6 py-3 text-xs font-bold tracking-wider text-white uppercase transition-colors hover:bg-[#0D3B2E]" style={label}>
                                    {auth.user ? 'Open the shop' : 'Log in to view all'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            </Reveal>
                        </div>
                    </section>

                    {/* ============ JOIN ============ */}
                    <section id="roles" className="px-6 py-20 lg:px-8">
                        <div className="mx-auto max-w-5xl text-center">
                            <Reveal>
                                <Tag center>Join</Tag>
                                <h2 className="mx-auto max-w-xl text-[28px] leading-9 font-bold tracking-tight text-[#00241A] sm:text-[40px] sm:leading-[48px]" style={head}>Join as a member, sell once verified</h2>
                                <p className="mx-auto mt-3 max-w-md text-[15px] leading-6 text-[#414845]">Everyone registers the same way. Farmers apply to sell from inside their account.</p>
                            </Reveal>

                            <div className="mx-auto mt-10 grid max-w-3xl gap-4 text-left md:grid-cols-2">
                                {roles.map((r, i) => (
                                    <Reveal
                                        key={r.name}
                                        delay={i * 120}
                                        className={`flex flex-col rounded-2xl p-6 ${r.featured ? 'border-2 border-[#22C55E] bg-white shadow-[0_8px_30px_-4px_rgba(13,59,46,0.12)]' : cardBase} ${cardLift}`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#22C55E] text-[#00241A]"><r.icon className="h-5 w-5" aria-hidden="true" /></span>
                                                <span className="text-xs font-bold tracking-wider uppercase" style={label}>{r.name}</span>
                                            </div>
                                            {r.featured && <span className="rounded-full bg-[#22C55E] px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#00241A] uppercase" style={label}>Grow with us</span>}
                                        </div>
                                        <p className="mt-5 min-h-12 text-[15px] leading-6 text-[#414845]">{r.text}</p>
                                        <ul className="mt-4 flex-1 space-y-3 text-sm">
                                            {r.points.map((p) => (
                                                <li key={p} className="flex items-start gap-2.5">
                                                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#00241A]"><Check className="h-3 w-3 text-[#22C55E]" strokeWidth={3} aria-hidden="true" /></span>
                                                    {p}
                                                </li>
                                            ))}
                                        </ul>
                                        <Link
                                            href={r.featured ? route('sell.start') : reg()}
                                            className={`mt-6 block rounded-full py-3.5 text-center text-xs font-bold tracking-[0.08em] uppercase transition-colors ${r.featured ? 'bg-[#22C55E] text-[#00241A] hover:bg-[#4ADE80]' : 'bg-[#00241A] text-[#22C55E] hover:bg-[#0D3B2E]'}`}
                                            style={label}
                                        >
                                            {r.cta}
                                        </Link>
                                    </Reveal>
                                ))}
                            </div>
                            <p className="mt-5 text-xs text-[#5A6B62]">
                                Already have an account?{' '}
                                <Link href={route('login')} className="font-semibold underline">Log in</Link>
                            </p>
                        </div>
                    </section>

                    {/* ============ CTA BANNER ============ */}
                    <section className="px-3 pb-3 sm:px-6">
                        <Reveal className="relative mx-auto max-w-[1320px] overflow-hidden rounded-3xl bg-[#00241A]">
                            <img src="/images/cow.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                            <div className="absolute inset-0 bg-gradient-to-r from-[#00241A]/95 via-[#00241A]/65 to-transparent" />
                            <div className="relative max-w-lg p-8 text-white sm:p-14">
                                <p className="mb-3 flex items-center gap-2 text-[11px] font-bold tracking-wider text-[#22C55E] uppercase" style={label}><Leaf className="h-4 w-4" aria-hidden="true" /> Join the agricultural shift</p>
                                <h2 className="text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl" style={head}>Plant with a buyer already waiting.</h2>
                                <p className="mt-4 text-[15px] leading-relaxed text-white/85">Create a free account to order from local farmers. Farmers can apply to sell once they are registered.</p>
                                <div className="mt-7"><LimeButton href={reg()}>Get started</LimeButton></div>
                            </div>
                        </Reveal>
                    </section>
                </main>

                {/* ============ FOOTER ============ */}
                <footer className="mt-10 bg-[#00241A] bg-[radial-gradient(ellipse_at_top_left,rgba(34,197,94,0.12),transparent_55%)] text-white">
                    <div className="mx-auto max-w-[1320px] px-6 lg:px-8">
                        <div className="grid gap-10 py-14 sm:grid-cols-2 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
                            <div className="max-w-xs">
                                <Link href="/" aria-label={BRAND} className="inline-flex"><Logo tone="light" /></Link>
                                <p className="mt-5 text-[13px] leading-relaxed text-white/65">Fresh produce, straight from local farmers to your table. Pre-order, pay online and pick up or get it delivered.</p>
                            </div>
                            <nav aria-label="Explore">
                                <p className="mb-4 text-sm font-semibold text-white">Explore</p>
                                <ul className="space-y-3 text-[13px] text-white/65">
                                    {NAV.slice(0, 4).map((n) => (
                                        <li key={n.id}><a href={`#${n.id}`} className="transition-colors hover:text-white">{n.label}</a></li>
                                    ))}
                                </ul>
                            </nav>
                            <nav aria-label="Join">
                                <p className="mb-4 text-sm font-semibold text-white">Join</p>
                                <ul className="space-y-3 text-[13px] text-white/65">
                                    <li><a href="#roles" className="transition-colors hover:text-white">Sell as a farmer</a></li>
                                    <li><a href="#pre-orders" className="transition-colors hover:text-white">Buy fresh produce</a></li>
                                    <li><Link href="/deliver/apply" className="transition-colors hover:text-white">Deliver as a courier</Link></li>
                                    <li><Link href={reg()} className="transition-colors hover:text-white">Register</Link></li>
                                    <li><Link href={route('login')} className="transition-colors hover:text-white">Log in</Link></li>
                                </ul>
                            </nav>
                            <div>
                                <p className="mb-4 text-sm font-semibold text-white">Why FarmLinked</p>
                                <ul className="space-y-3 text-[13px] text-white/65">
                                    <li className="flex items-center gap-2"><UserRound className="h-4 w-4 text-[#22C55E]" aria-hidden="true" /> Verified farmers</li>
                                    <li className="flex items-center gap-2"><Tags className="h-4 w-4 text-[#22C55E]" aria-hidden="true" /> Farmers set fair prices</li>
                                    <li className="flex items-center gap-2"><Lock className="h-4 w-4 text-[#22C55E]" aria-hidden="true" /> Refunds if something is wrong</li>
                                    <li className="flex items-center gap-2"><Truck className="h-4 w-4 text-[#22C55E]" aria-hidden="true" /> Pickup or delivery</li>
                                </ul>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-6 text-xs text-white/55">
                            <p>© {new Date().getFullYear()} FarmLinked. All rights reserved.</p>
                            <p>Made for local Filipino farmers.</p>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
