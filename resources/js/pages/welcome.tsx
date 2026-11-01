import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { type ReactNode } from 'react';

const BRAND = 'FarmLinked';
const LOGO = '/images/logo.png'; // cropped logo, save it in /public/images

const PHOTOS = {
    hero: '/images/stall.jpg',
    center: '/images/prutas.jpg',
    about: '/images/buhat.jpg',
    services: '/images/gulay.jpg',
    kalabasa: '/images/harvest.jpg',
    baboy: '/images/meat.jpg',
    prutas: '/images/prutas.jpg',
    cta: '/images/cow.jpg',
};

const c = {
    white: '#FFFFFF',
    tray: '#F6F6F4',
    forest: '#004839',
    lime: '#E5FB6E',
    ink: '#111111',
    sage: '#727E6E',
};

const sans = { fontFamily: "'Figtree', system-ui, sans-serif" };
const mono = { fontFamily: "'DM Mono', ui-monospace, monospace" };
const tight = { ...sans, letterSpacing: '-0.035em' };

function Photo({ src, label, className = '', dim = false }: { src: string; label: string; className?: string; dim?: boolean }) {
    if (src) return <img src={src} alt="" className={'h-full w-full object-cover ' + className} />;
    return (
        <div className={'flex h-full w-full items-center justify-center border-2 border-dashed border-[#727E6E]/60 bg-[#F6F6F4] p-4 text-center ' + className}>
            <p className="text-xs leading-snug text-[#004839]" style={mono}>
                PHOTO NEEDED
                <br />
                <span className={dim ? 'opacity-80' : ''}>{label}</span>
            </p>
        </div>
    );
}

function Tag({ children }: { children: ReactNode }) {
    return (
        <p className="mb-4 flex items-center justify-center gap-2 text-[11px] tracking-[0.16em] uppercase" style={mono}>
            <span className="h-1.5 w-1.5 rounded-full bg-[#111111]" />
            {children}
        </p>
    );
}

function Arrow() {
    return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M3 11 11 3M5 3h6v6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function Pill({ href, children, tone = 'sun' }: { href: string; children: ReactNode; tone?: 'sun' | 'dark' | 'glass' }) {
    const tones = {
        sun: 'bg-[#E5FB6E] text-[#111111] [&>span]:bg-[#004839] [&>span]:text-[#E5FB6E]',
        dark: 'bg-[#004839] text-[#E5FB6E] [&>span]:bg-[#E5FB6E] [&>span]:text-[#004839]',
        glass: 'bg-white/30 text-white backdrop-blur [&>span]:hidden',
    };
    return (
        <Link
            href={href}
            className={`inline-flex items-center gap-3 rounded-full py-1.5 pr-1.5 pl-5 text-xs tracking-[0.14em] uppercase transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#004839] ${tones[tone]} ${tone === 'glass' ? 'pr-5' : ''}`}
            style={mono}
        >
            {children}
            <span className="flex h-8 w-8 items-center justify-center rounded-full">
                <Arrow />
            </span>
        </Link>
    );
}

const features = [
    { icon: '', title: 'Upcoming harvests', text: 'See what nearby farmers are growing and when it will be ready, before the crop is out of the ground.' },
    { icon: '', title: 'Pre-orders', text: 'Reserve a quantity and agree on the price ahead of time. No surprise at harvest.' },
    { icon: '', title: 'Connect and message', text: 'Find farmers to connect with and talk directly about quantity, price and delivery.' },
    { icon: '', title: 'Orders and receipts', text: 'Track every order from reservation to delivery and keep your receipts in one place.' },
    { icon: '', title: 'Verified sellers', text: 'Farmers apply and the admin reviews them first, so you know you are buying from a real grower.' },
    { icon: '', title: 'Seller dashboard', text: 'Approved farmers post crops, manage pre-orders and track deliveries, so less of the harvest goes to waste.' },
];

const bars = [30, 44, 38, 62, 78, 100];

const sideItems = ['Home', 'Upcoming harvest', 'Farmers to connect', 'My pre-orders', 'My orders & receipts', 'Messages'];

const steps = [
    {
        n: '1',
        title: 'Register or log in',
        text: 'Everyone starts as a regular member. Create an account or log in to reach the main page.',
        art: (
            <div className="mx-auto w-full max-w-xs space-y-2">
                <div className="h-9 rounded-lg bg-[#F6F6F4] px-3 py-2 text-xs text-[#727E6E]">Email</div>
                <div className="h-9 rounded-lg bg-[#F6F6F4] px-3 py-2 text-xs text-[#727E6E]">Password</div>
                <div className="rounded-full bg-[#E5FB6E] py-2.5 text-center text-[11px] tracking-[0.14em] uppercase" style={mono}>Log in / Register</div>
            </div>
        ),
    },
    {
        n: '2',
        title: 'Browse the main page',
        text: 'A sidebar gives you upcoming harvests, farmers to connect with, your pre-orders, orders and receipts, and messages.',
        art: (
            <div className="mx-auto flex w-full max-w-xs gap-3">
                <ul className="w-40 shrink-0 space-y-1 text-[11px]">
                    {sideItems.map((s, i) => (
                        <li key={s} className={'rounded-md px-2 py-1.5 ' + (i === 0 ? 'bg-[#004839] text-white' : 'bg-[#F6F6F4]')}>{s}</li>
                    ))}
                </ul>
                <div className="flex flex-1 flex-col items-end">
                    <span className="rounded-full bg-[#E5FB6E] px-3 py-1 text-[10px] font-medium">Sell</span>
                </div>
            </div>
        ),
    },
    {
        n: '3',
        title: 'Apply to sell',
        text: 'Click Sell and confirm you are a real farmer. Fill out the form and upload the requirements to apply.',
        art: (
            <div className="mx-auto w-full max-w-xs rounded-xl border border-[#111111]/10 p-3">
                <p className="text-sm font-semibold">Are you a farmer who wants to sell?</p>
                <div className="mt-2 space-y-1.5 text-[11px] text-[#727E6E]">
                    <div className="rounded-md bg-[#F6F6F4] px-2 py-1.5">Farm location</div>
                    <div className="rounded-md bg-[#F6F6F4] px-2 py-1.5">Crops you grow</div>
                    <div className="rounded-md bg-[#F6F6F4] px-2 py-1.5">Upload proof</div>
                </div>
                <div className="mt-3 rounded-full bg-[#004839] py-2 text-center text-[10px] tracking-[0.14em] text-[#E5FB6E] uppercase" style={mono}>Submit application</div>
            </div>
        ),
    },
    {
        n: '4',
        title: 'Admin reviews it',
        text: 'Your application goes to the admin page. They check the details to make sure only real farmers can sell.',
        art: (
            <div className="mx-auto w-full max-w-xs rounded-xl border border-[#111111]/10 p-3">
                <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Juan D. · Gapan</p>
                    <span className="rounded-full bg-[#E5FB6E] px-2 py-0.5 text-[10px]">Pending</span>
                </div>
                <p className="mt-1 text-[11px] text-[#727E6E]">Palay, sibuyas · proof attached</p>
                <div className="mt-3 flex gap-2">
                    <span className="flex-1 rounded-full bg-[#004839] py-1.5 text-center text-[11px] text-white">Approve</span>
                    <span className="flex-1 rounded-full bg-[#F6F6F4] py-1.5 text-center text-[11px]">Reject</span>
                </div>
            </div>
        ),
    },
    {
        n: '5',
        title: 'Get approved and start selling',
        text: 'You get a notification. The Sell button now opens your seller dashboard, and Home stays in the sidebar so you can still see other farmers\u2019 posts.',
        art: (
            <div className="mx-auto w-full max-w-xs space-y-2">
                <div className="flex items-center gap-2 rounded-xl bg-[#E5FB6E]/50 p-3 text-xs text-[#004839]">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#004839] text-white">{'\u2713'}</span>
                    You are approved to sell!
                </div>
                <div className="rounded-full bg-[#004839] py-2.5 text-center text-[11px] tracking-[0.14em] text-[#E5FB6E] uppercase" style={mono}>Go to seller dashboard</div>
            </div>
        ),
    },
];

const roles = [
    {
        icon: '🛒',
        name: 'Member',
        text: 'Everyone starts here. Browse harvests and pre-order from local farmers.',
        points: ['Browse upcoming harvests', 'Pre-order and agree on a price', 'Connect and message farmers', 'Track orders and receipts'],
        cta: 'Register as member',
    },
    {
        icon: '🧑‍🌾',
        name: 'Seller (Farmer)',
        text: 'Real farmers who want to sell. Register first, then apply from your account.',
        points: ['Click Sell and submit your farm details', 'Upload proof that you are a farmer', 'Get verified by the admin', 'Post crops and manage your orders'],
        cta: 'Register, then apply to sell',
    },
];

/* The three cards in "Open for pre-order". `key` must match a name in PHOTOS above.
   The titles and prices are sample text, edit them freely. */
const openCrops = [
    { key: 'kalabasa' as const, title: 'Kalabasa, 1.2 ha in Gapan', text: 'Harvest in 6 weeks · ₱22 / kg' },
    { key: 'baboy' as const, title: 'Baboy, 20 heads', text: 'Ready in 12 weeks · ₱190 / kg' },
    { key: 'prutas' as const, title: 'Mangga at dalandan', text: 'Harvest in 4 weeks · ₱85 / kg' },
];

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;
    const reg = (role?: string) => (role ? route('register', { role }) : route('register'));

    return (
        <>
            <Head title="Sell your harvest before you plant it">
                <link rel="preconnect" href="https://fonts.bunny.net" />
                <link href="https://fonts.bunny.net/css?family=figtree:400,500,600,700|dm-mono:400,500" rel="stylesheet" />
            </Head>

            <div className="min-h-screen bg-white text-[#111111]" style={sans}>
                {/* ============ HERO ============ */}
                <section className="p-2 sm:p-3">
                    <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-b from-[#004839] via-[#004839] to-[#727E6E]">
                        {PHOTOS.hero ? (
                            <>
                                <img src={PHOTOS.hero} alt="" className="absolute inset-0 h-full w-full object-cover object-right" />
                                <div className="absolute inset-0 bg-[#111111]/35" />
                            </>
                        ) : (
                            <>
                                {/* placeholder meadow shapes until the hero photo is added */}
                                <svg className="absolute right-0 bottom-0 left-0 w-full" viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden="true">
                                    <path d="M0 120C200 60 380 150 600 110S1000 50 1200 100V220H0Z" fill="#727E6E" />
                                    <path d="M0 160C240 120 420 190 660 150S1010 120 1200 160V220H0Z" fill="#E5FB6E" />
                                </svg>
                                <p className="absolute top-24 right-4 hidden rounded border border-dashed border-white/80 px-2 py-1 text-[10px] text-white sm:block" style={mono}>
                                    PHOTO NEEDED: wide field and sky, 2400x1300
                                </p>
                            </>
                        )}

                        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
                            {/* LOGO (white pill keeps the dark green end of the logo readable on the photo) */}
                            <Link href="/" className="flex items-center rounded-full bg-white px-4 py-2 shadow-md" aria-label={BRAND}>
                                <img src={LOGO} alt={BRAND} className="h-4 w-auto sm:h-6" />
                            </Link>
                            <nav className="hidden gap-8 text-[11px] tracking-[0.16em] text-white uppercase md:flex" style={mono}>
                                <a href="#home" className="hover:underline">Home</a>
                                <a href="#about" className="hover:underline">About</a>
                                <a href="#features" className="hover:underline">Features</a>
                                <a href="#how" className="hover:underline">How it works</a>
                                <a href="#roles" className="hover:underline">Join</a>
                            </nav>
                            <div className="flex items-center gap-3">
                                {auth.user ? (
                                    <Link href={route('dashboard')} className="rounded-full bg-[#E5FB6E] px-5 py-2.5 text-[11px] tracking-[0.14em] uppercase" style={mono}>
                                        Dashboard
                                    </Link>
                                ) : (
                                    <>
                                        <Link href={route('login')} className="hidden text-[11px] tracking-[0.14em] text-white uppercase hover:underline sm:inline" style={mono}>
                                            Log in
                                        </Link>
                                        <Link href={route('register')} className="rounded-full bg-[#E5FB6E] px-5 py-2.5 text-[11px] tracking-[0.14em] uppercase" style={mono}>
                                            Register
                                        </Link>
                                    </>
                                )}
                            </div>
                        </header>

                        <div id="home" className="relative mx-auto max-w-3xl px-6 pt-12 text-center text-white sm:pt-16">
                            <h1 className="text-5xl leading-[1.02] font-semibold sm:text-6xl lg:text-7xl" style={tight}>
                                Sell the harvest
                                <br />
                                <span className="text-white/75">before you plant it.</span>
                            </h1>
                            <p className="mx-auto mt-5 max-w-lg text-[15px] leading-relaxed text-white/90">
                                Local farmers post what they will grow. Buyers reserve it and agree on the price in advance, so no harvest is sold below cost just to avoid spoiling.
                            </p>
                            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                                <a href="#how" className="rounded-full bg-white/30 px-6 py-3.5 text-xs tracking-[0.14em] uppercase backdrop-blur hover:bg-white/40" style={mono}>
                                    How it works
                                </a>
                                <Pill href={reg()}>Get started</Pill>
                            </div>
                        </div>

                        {/* floating cards */}
                        <div className="relative mx-auto mt-14 flex max-w-5xl items-end justify-center gap-3 px-4 pb-16 sm:gap-4">
                            <div className="hidden w-40 translate-y-3 -rotate-6 rounded-2xl bg-white p-3 shadow-xl md:block">
                                <p className="text-[11px] text-[#727E6E]">Palay · reserved</p>
                                <p className="text-4xl font-semibold" style={tight}>80%</p>
                                <div className="mt-2 h-1.5 rounded-full bg-[#111111]/10"><div className="h-1.5 w-4/5 rounded-full bg-[#004839]" /></div>
                            </div>
                            <div className="w-40 -translate-y-1 -rotate-3 rounded-2xl bg-white p-3 shadow-xl sm:w-44">
                                <p className="text-[11px] text-[#727E6E]">Agreed price</p>
                                <p className="text-3xl font-semibold" style={tight}>₱19.50</p>
                                <p className="mt-1 text-[11px] text-[#727E6E]">per kilo, locked</p>
                            </div>
                            {/* PHOTO: center card */}
                            <div className="h-44 w-40 overflow-hidden rounded-2xl shadow-xl sm:w-44">
                                <Photo src={PHOTOS.center} label="Farmer's hands holding fresh produce, 600x600" />
                            </div>
                            <div className="w-40 translate-y-1 rotate-3 rounded-2xl bg-[#111111] p-3 text-white shadow-xl sm:w-44">
                                <p className="text-sm leading-snug">
                                    Harvest in <span className="rounded-full bg-[#E5FB6E] px-1.5 font-semibold text-[#004839]">11</span> weeks, buyer already waiting.
                                </p>
                            </div>
                            <div className="hidden w-40 translate-y-3 rotate-6 rounded-2xl bg-white p-3 shadow-xl md:block">
                                <p className="text-[11px] text-[#727E6E]">Reserved per week</p>
                                <div className="mt-2 flex h-14 items-end gap-1">
                                    {bars.map((h, i) => (
                                        <div key={i} className="flex-1 rounded-t-sm" style={{ height: `${h}%`, background: i === bars.length - 1 ? c.forest : 'rgba(114,126,110,0.25)' }} />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ============ ABOUT ============ */}
                <section id="about" className="mx-auto max-w-5xl px-5 py-16 text-center">
                    <Tag>About</Tag>
                    <h2 className="text-4xl leading-[1.12] font-semibold sm:text-5xl" style={tight}>
                        A farm-to-market platform for fairer prices{' '}
                        <span className="text-[#727E6E]">and harvests that reach the table instead of going to waste.</span>
                    </h2>
                </section>

                <section className="mx-auto grid max-w-5xl gap-3 px-5 pb-20 md:grid-cols-3">
                    {/* photo + verified promise */}
                    <div className="relative min-h-[22rem] overflow-hidden rounded-3xl bg-[#004839] md:row-span-2">
                        {/* PHOTO: about card. object-[40%_50%] keeps the two farmers in frame, change the % to shift it */}
                        <div className="absolute inset-0"><Photo src={PHOTOS.about} label="Smiling farmer in the field, 800x900 portrait" className="object-[40%_50%]" /></div>
                        <div className="absolute right-3 bottom-3 left-3 rounded-2xl bg-white p-4">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5FB6E] px-2.5 py-1 text-[10px] tracking-[0.12em] text-[#004839] uppercase" style={mono}>
                                <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#004839] text-[8px] text-[#E5FB6E]">{'\u2713'}</span>
                                Verified
                            </span>
                            <p className="mt-3 text-3xl font-semibold" style={tight}>Real farmers only</p>
                            <p className="mt-1 text-sm text-[#111111]/70">Every seller applies and is reviewed by an admin before they can post.</p>
                        </div>
                    </div>

                    {/* pre-order */}
                    <div className="flex flex-col justify-between rounded-3xl bg-[#E5FB6E] p-6">
                        <p className="text-sm">Pre-orders</p>
                        <div className="mt-8">
                            <p className="text-4xl font-semibold" style={tight}>Reserve early</p>
                            <div className="mt-4 h-2 rounded-full bg-[#004839]/15"><div className="h-2 w-3/5 rounded-full bg-[#004839]" /></div>
                            <p className="mt-3 text-sm">Reserve a quantity now and agree on the price before the crop is planted.</p>
                        </div>
                    </div>

                    {/* messages */}
                    <div className="flex flex-col justify-between rounded-3xl bg-[#F6F6F4] p-6">
                        <p className="text-sm text-[#111111]/70">Messages</p>
                        <div className="mt-6 space-y-2 text-xs">
                            <p className="max-w-[80%] rounded-2xl rounded-bl-sm bg-white px-3 py-2">Harvest is ready Nov 4.</p>
                            <p className="ml-auto max-w-[80%] rounded-2xl rounded-br-sm bg-[#004839] px-3 py-2 text-white">Reserve 50 kg for me, please.</p>
                        </div>
                        <p className="mt-4 text-sm text-[#111111]/80">Talk to farmers directly and settle the details.</p>
                    </div>

                    {/* orders and receipts */}
                    <div className="flex flex-col justify-between rounded-3xl bg-white p-6 ring-1 ring-[#111111]/10">
                        <p className="text-sm text-[#111111]/70">Orders &amp; receipts</p>
                        <div className="mt-6 space-y-1.5 text-xs">
                            {[['Kamatis, 50 kg', 'Delivered'], ['Sibuyas, 30 kg', 'On the way'], ['Palay, 100 kg', 'Reserved']].map(([a, b]) => (
                                <div key={a} className="flex items-center justify-between rounded-lg bg-[#F6F6F4] px-3 py-2">
                                    <span>{a}</span>
                                    <span className="text-[#727E6E]">{b}</span>
                                </div>
                            ))}
                        </div>
                        <p className="mt-4 text-sm text-[#111111]/80">Every order is tracked and every receipt is saved.</p>
                    </div>

                    {/* direct */}
                    <div className="flex items-center justify-between rounded-3xl bg-[#004839] p-6 text-white">
                        <p className="max-w-[9rem] text-sm leading-snug">Fewer middlemen taking a cut.</p>
                        <p className="text-4xl font-semibold" style={tight}>Direct</p>
                    </div>
                </section>

                {/* ============ FEATURES ============ */}
                <section id="features" className="mx-auto max-w-5xl px-5 pb-20 text-center">
                    <Tag>Features</Tag>
                    <h2 className="mx-auto max-w-2xl text-4xl leading-[1.1] font-semibold sm:text-5xl" style={tight}>Everything a farm and its buyers need in one place</h2>
                    <p className="mx-auto mt-4 max-w-md text-sm text-[#111111]/70">Browse, pre-order and message farmers. Verified farmers sell from their own dashboard.</p>
                    <div className="mt-6"><Pill href={reg()} tone="dark">Get started</Pill></div>

                    <div className="mt-10 rounded-[1.75rem] bg-[#F6F6F4] p-2">
                        <div className="grid gap-2 md:grid-cols-3">
                            {features.map((f) => (
                                <div key={f.title} className="flex min-h-[11rem] flex-col justify-between rounded-2xl bg-white p-5 text-left">
                                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E5FB6E]">{f.icon}</span>
                                    <div>
                                        <h3 className="text-lg font-semibold" style={tight}>{f.title}</h3>
                                        <p className="mt-1 text-sm leading-snug text-[#727E6E]">{f.text}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {/* PHOTO: wide strip under the features */}
                        <div className="mt-2 h-56 overflow-hidden rounded-2xl">
                            <Photo src={PHOTOS.services} label="Farmer and buyer talking over crates of produce, 1400x500 wide crop" />
                        </div>
                    </div>
                </section>

                {/* ============ HOW IT WORKS ============ */}
                <section id="how" className="mx-auto max-w-5xl px-5 pb-20">
                    <div className="text-center">
                        <Tag>How it works</Tag>
                        <h2 className="mx-auto max-w-2xl text-4xl leading-[1.1] font-semibold sm:text-5xl" style={tight}>From sign-up to your first sale</h2>
                        <p className="mx-auto mt-4 max-w-md text-sm text-[#111111]/70">Five simple steps, and only verified farmers get to sell.</p>
                    </div>

                    <div className="relative mt-12 rounded-[1.75rem] bg-[#F6F6F4] p-2 md:p-6">
                        {/* center line (desktop only) */}
                        <div className="absolute top-12 bottom-12 left-1/2 hidden w-px -translate-x-1/2 bg-[#004839]/15 md:block" />

                        {steps.map((s, i) => (
                            <div key={s.n} className="relative grid items-center gap-3 py-2 md:grid-cols-2 md:gap-20 md:py-5">
                                <div className={'rounded-2xl bg-white p-5 ' + (i % 2 ? 'md:order-2' : '')}>{s.art}</div>
                                <div className={'px-3 pb-3 md:px-0 md:pb-0 ' + (i % 2 ? 'md:order-1 md:text-right' : '')}>
                                    <h3 className="text-xl font-semibold" style={tight}>{s.title}</h3>
                                    <p className="mt-2 max-w-sm text-sm leading-snug text-[#111111]/70 md:inline-block">{s.text}</p>
                                </div>
                                {/* number badge on the center line */}
                                <span className="absolute top-1/2 left-1/2 hidden h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#004839] text-sm font-semibold text-[#E5FB6E] md:flex" style={mono}>
                                    {s.n}
                                </span>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ============ JOIN ============ */}
                <section id="roles" className="mx-auto max-w-5xl px-5 pb-20 text-center">
                    <Tag>Join</Tag>
                    <h2 className="mx-auto max-w-xl text-4xl leading-[1.1] font-semibold sm:text-5xl" style={tight}>Join as a member, sell once verified</h2>
                    <p className="mx-auto mt-4 max-w-md text-sm text-[#111111]/70">Everyone registers the same way. Farmers apply to sell from inside their account.</p>
                    <div className="mx-auto mt-10 grid max-w-3xl gap-2 rounded-[1.75rem] bg-[#F6F6F4] p-2 text-left md:grid-cols-2">
                        {roles.map((r) => (
                            <div key={r.name} className="flex flex-col rounded-2xl bg-white p-5">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E5FB6E]">{r.icon}</span>
                                    <span className="text-xs tracking-[0.14em] uppercase" style={mono}>{r.name}</span>
                                </div>
                                <p className="mt-5 min-h-10 text-sm text-[#111111]/70">{r.text}</p>
                                <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                                    {r.points.map((p) => (
                                        <li key={p} className="flex items-start gap-2.5">
                                            <svg className="mt-0.5 shrink-0" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="#004839" /><path d="m4.5 8.2 2.3 2.2 4.4-4.6" stroke="#E5FB6E" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                            {p}
                                        </li>
                                    ))}
                                </ul>
                                <Link href={reg()} className="mt-6 block rounded-full bg-[#004839] py-3.5 text-center text-xs tracking-[0.14em] text-[#E5FB6E] uppercase hover:bg-[#111111]" style={mono}>
                                    {r.cta}
                                </Link>
                            </div>
                        ))}
                    </div>
                    <p className="mt-5 text-xs text-[#727E6E]">
                        Already have an account?{' '}
                        <Link href={route('login')} className="underline">Log in</Link>
                    </p>
                </section>

                {/* ============ OPEN CROPS (replaces blog) ============ */}
                <section className="mx-auto max-w-5xl px-5 pb-16">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="mb-4 flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase" style={mono}>
                                <span className="h-1.5 w-1.5 rounded-full bg-[#111111]" /> Fresh listings
                            </p>
                            <h2 className="text-4xl font-semibold sm:text-5xl" style={tight}>Open for pre-order</h2>
                            <p className="mt-3 max-w-sm text-sm text-[#111111]/70">Sample listings showing how a crop looks before harvest. Real ones appear here once verified farmers post them.</p>
                        </div>
                        <Pill href={route('login')} tone="dark">Log in to view all</Pill>
                    </div>
                    <div className="mt-8 grid gap-3 md:grid-cols-3">
                        {/* PHOTOS: these 3 cards use PHOTOS.kalabasa, PHOTOS.baboy, PHOTOS.prutas */}
                        {openCrops.map((o) => (
                            <div key={o.key} className="relative h-96 overflow-hidden rounded-3xl bg-[#004839]">
                                <div className="absolute inset-0"><Photo src={PHOTOS[o.key]} label={`${o.title.split(',')[0]} photo, 900x1000 portrait`} /></div>
                                <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/70 via-transparent to-transparent" />
                                <div className="absolute right-5 bottom-5 left-5 text-white">
                                    <h3 className="text-lg font-medium" style={tight}>{o.title}</h3>
                                    <p className="mt-0.5 text-sm text-white/80">{o.text}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ============ CTA BANNER ============ */}
                <section className="mx-auto max-w-5xl px-5 pb-3">
                    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#004839] to-[#727E6E]">
                        {PHOTOS.cta ? (
                            <>
                                <img src={PHOTOS.cta} alt="" className="absolute inset-0 h-full w-full object-cover" />
                                {/* green fade on the left so the white text stays readable */}
                                <div className="absolute inset-0 bg-gradient-to-r from-[#004839]/90 via-[#004839]/55 to-transparent" />
                            </>
                        ) : (
                            <p className="absolute top-3 right-3 rounded border border-dashed border-white/80 px-2 py-1 text-[10px] text-white" style={mono}>
                                PHOTO NEEDED: wide meadow or rice terraces, 2000x900
                            </p>
                        )}
                        <div className="relative max-w-md p-8 text-white sm:p-12">
                            <h2 className="text-4xl leading-[1.05] font-semibold sm:text-5xl" style={tight}>Plant with a buyer already waiting.</h2>
                            <p className="mt-4 text-sm leading-relaxed text-white/90">Create a free account to pre-order from local farmers. Farmers can apply to sell once they are registered.</p>
                            <div className="mt-6"><Pill href={reg()}>Get started</Pill></div>
                        </div>
                    </div>
                </section>

                {/* ============ FOOTER ============ */}
                <footer className="p-2 sm:p-3">
                    <div className="mx-auto max-w-[67rem] rounded-3xl bg-[#111111] p-8 text-white sm:p-10">
                        <div className="flex flex-wrap justify-between gap-10">
                            <div className="max-w-xs">
                                {/* LOGO */}
                                <Link href="/" className="inline-flex items-center rounded-xl bg-white px-4 py-2.5" aria-label={BRAND}>
                                    <img src={LOGO} alt={BRAND} className="h-5 w-auto" />
                                </Link>
                                <p className="mt-3 text-sm leading-relaxed text-white/70">Web-based farm-to-market linkage and produce management for local farmers.</p>
                            </div>
                            <div className="grid grid-cols-2 gap-x-16 gap-y-3 text-sm">
                                <a href="#home" className="hover:underline">Home</a>
                                <a href="#features" className="hover:underline">Features</a>
                                <a href="#how" className="hover:underline">How it works</a>
                                <a href="#about" className="hover:underline">About</a>
                                <a href="#roles" className="hover:underline">Join</a>
                                <Link href={route('login')} className="hover:underline">Log in</Link>
                                <Link href={route('register')} className="hover:underline">Register</Link>
                            </div>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}