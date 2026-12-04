import OnboardingModal from '@/components/onboarding-modal';
import ProductPlaceholder from '@/components/product-placeholder';
import { Reveal } from '@/components/reveal';
import { Stars } from '@/components/stars';
import WebsiteReview from '@/components/website-review';
import AppLayout from '@/layouts/app-layout';
import { notify } from '@/lib/ask';
import { unitLabel } from '@/lib/units';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Apple,
    ArrowRight,
    CalendarDays,
    Carrot,
    ChevronLeft,
    ChevronRight,
    Drumstick,
    Egg,
    Fish,
    Heart,
    LayoutGrid,
    Leaf,
    Milk,
    Package,
    Sprout,
    Store,
    Wheat,
    X,
    Truck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const breadcrumbs = [{ title: 'Home', href: '/dashboard' }];
const PER_PAGE = 9; // fills the three columns evenly
// one small icon per category; anything new gets the sprout
const CATEGORY_ICONS: Record<string, typeof Sprout> = {
    All: LayoutGrid,
    Fruits: Apple,
    Vegetables: Carrot,
    'Rice and Grains': Wheat,
    'Meat and Poultry': Drumstick,
    'Fish and Seafood': Fish,
    'Dairy Products': Milk,
    Eggs: Egg,
    'Herbs and Spices': Leaf,
    'Seeds and Seedlings': Sprout,
    'Farm Supplies': Package,
};

type Product = {
    id: number;
    name: string;
    description: string | null;
    category: string | null;
    price: number; // price per main unit
    unit: string;
    stock: number;
    harvest_date: string | null;
    preorder: string | null;
    harvest_sort: string | null;
    reserved_qty: number;
    reserved_pct: number;
    photo: string | null;
    farmer: string | null;
    posted: string;
    wished: boolean;
    rating: number | null;
    reviews: number;
    top_seller: boolean;
    mine: boolean;
};

type Props = {
    products: Product[];
    sellerStatus: 'pending' | 'approved' | 'rejected' | null;
    courierStatus: 'pending' | 'approved' | 'rejected' | null;
    rejectionNote: string | null;
    canRateSite: boolean;
    siteReview: { rating: number; comment: string | null } | null;
};

/* TOP BANNER: the Sell card (changes with the seller status) */
function SellBanner({ status, note }: { status: Props['sellerStatus']; note: string | null }) {
    let title = 'Want to sell your harvest?';
    let text =
        'You need a valid ID, your farm address, what you plan to sell, and (optional) a photo of your farm. An admin reviews every application.';
    let href = '/sell/apply';
    let button = 'Sell';

    if (status === 'approved') {
        title = 'You are an approved seller';
        text = 'Post your harvest and manage your products from your seller dashboard.';
        href = '/farmer';
        button = 'Seller dashboard';
    } else if (status === 'pending') {
        title = 'Your application is under review';
        text = 'An admin is checking your requirements. You can sell once it is approved.';
        button = 'View status';
    } else if (status === 'rejected') {
        title = 'Your application was not approved';
        text = note ? `Reason: ${note}` : 'Please check your details and try again.';
        button = 'Apply again';
    }

    return <Banner icon={Store} title={title} text={text} href={href} button={button} />;
}

/* Next to the Sell card: buyers can also apply to deliver orders (one role per account, so only when not applying to sell) */
function CourierBanner({ status }: { status: Props['courierStatus'] }) {
    const [title, text, button] =
        status === 'pending'
            ? ['Your courier application is under review', 'An admin is checking your ID and license. You can deliver once it is approved.', 'View status']
            : status === 'rejected'
              ? ['Your courier application was not approved', 'Please check your details and try again.', 'Apply again']
              : ['Deliver with FarmLinked', 'Earn the delivery fee on orders near you.', 'Apply as courier'];

    return <Banner icon={Truck} title={title} text={text} href="/deliver/apply" button={button} />;
}

/* TOP BANNER look, shared by the Sell and courier cards */
function Banner({ icon: Icon, title, text, href, button }: { icon: typeof Store; title: string; text: string; href: string; button: string }) {
    return (
        <section className="flex flex-wrap items-center gap-4 rounded-2xl bg-[#0D3B2E] px-5 py-4 text-white shadow-sm sm:px-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#22C55E]/15 text-[#22C55E]">
                <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-[16rem] flex-1">
                <h2 className="text-[17px] leading-snug font-bold">{title}</h2>
                <p className="mt-0.5 text-sm leading-relaxed text-white/80">{text}</p>
            </div>
            <Link
                href={href}
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#22C55E] px-6 text-sm font-bold text-[#0D3B2E] transition hover:brightness-95"
            >
                {button}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
        </section>
    );
}

/* FEED: one product card */
// admins moderate the store and cannot buy (the server refuses it too), so they get no cart or wishlist buttons
const useIsAdmin = () => (usePage().props as { auth?: { user?: { role?: string } } }).auth?.user?.role === 'admin';

function Post({ p }: { p: Product }) {
    const admin = useIsAdmin();
    const farmer = p.farmer ?? 'Farmer';

    return (
        <article className="fl-card fl-panel group relative flex h-full flex-col overflow-hidden">
            {/* Photo (or a friendly placeholder) with the category tag */}
            <Link
                href={`/products/${p.id}`}
                aria-label={`View ${p.name}`}
                className="relative block aspect-[4/3] shrink-0 overflow-hidden bg-[#E6EFE1] dark:bg-neutral-800"
            >
                {p.photo ? (
                    <img
                        src={p.photo}
                        alt={p.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                ) : (
                    <ProductPlaceholder category={p.category} />
                )}
                {p.top_seller && (
                    <span className="absolute right-3 bottom-3 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-neutral-900 shadow-sm">
                        Top seller
                    </span>
                )}
                {p.category && (
                    <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#0D3B2E] shadow-sm">
                        {p.category}
                    </span>
                )}
            </Link>
            {!admin && (
                <button
                    type="button"
                    aria-label={p.wished ? 'Remove from wishlist' : 'Save to wishlist'}
                    aria-pressed={p.wished}
                    onClick={() => router.post(`/wishlist/${p.id}`, {}, { preserveScroll: true })}
                    className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm"
                >
                    <Heart className={`h-4 w-4 ${p.wished ? 'fill-red-600 text-red-600' : 'text-neutral-600'}`} aria-hidden="true" />
                </button>
            )}

            <div className="flex flex-1 flex-col gap-2.5 p-4">
                {/* Who posted it */}
                <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#22C55E] text-xs font-bold text-[#0D3B2E]">
                        {farmer.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{farmer}</p>
                        <p className="text-muted-foreground text-xs">Posted {p.posted}</p>
                    </div>
                </div>

                {/* What they are selling */}
                <div>
                    <h3 className="text-lg leading-snug font-bold">{p.name}</h3>
                    {p.rating !== null && (
                        <p className="text-muted-foreground mt-1 flex items-center gap-1.5 text-xs">
                            <Stars value={p.rating} /> {p.rating} ({p.reviews})
                        </p>
                    )}
                    {p.description && <p className="text-muted-foreground mt-1 line-clamp-1 text-sm">{p.description}</p>}
                </div>

                {p.harvest_date && (
                    <p
                        className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${p.preorder ? 'bg-amber-100 text-amber-800' : 'bg-[#E7F4E9] text-[#0D3B2E]'}`}
                    >
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        {p.preorder ? `Pre-order · ready on ${p.preorder}` : `Harvest: ${p.harvest_date}`}
                    </p>
                )}

                {/* pre-orders: how much of the coming harvest is already taken */}
                {p.preorder && (
                    <div>
                        <div className="flex justify-between gap-2 text-xs">
                            <span className="text-muted-foreground">
                                {p.reserved_qty} {unitLabel(p.unit)} pre-ordered
                            </span>
                            <span className="font-bold text-[#0D3B2E] dark:text-[#22C55E]">{p.reserved_pct}% reserved</span>
                        </div>
                        <div
                            role="progressbar"
                            aria-label="Reserved"
                            aria-valuenow={p.reserved_pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#E7F4E9] dark:bg-white/10"
                        >
                            <div className="h-full rounded-full bg-[#2F8F4E]" style={{ width: `${p.reserved_pct}%` }} />
                        </div>
                    </div>
                )}

                {/* Price, stock and button */}
                <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                    <p className="font-label text-[22px] leading-none font-extrabold text-[#0D3B2E] dark:text-[#22C55E]">
                        ₱{p.price.toLocaleString()}
                        <span className="text-muted-foreground ml-1 text-sm font-normal">/ {unitLabel(p.unit)}</span>
                    </p>
                    {p.stock > 0 && (
                        <span className="rounded-full bg-[#22C55E] px-2.5 py-1 text-xs font-bold text-[#3F4C00]">{p.stock} in stock</span>
                    )}
                </div>

                {admin ? null : p.mine ? (
                    <Link
                        href="/farmer/products"
                        className="flex h-11 items-center justify-center rounded-xl border-2 border-[#0D3B2E] text-sm font-bold text-[#0D3B2E] dark:border-[#22C55E] dark:text-[#22C55E]"
                    >
                        Your product · Manage
                    </Link>
                ) : (
                    <button
                        type="button"
                        onClick={() =>
                            router.post(
                                '/cart',
                                { product_id: p.id, unit: p.unit, quantity: 1, next: 'cart' },
                                { preserveScroll: true, onError: (e) => void notify(e.quantity ?? 'Could not add to cart.') },
                            )
                        }
                        className="flex h-11 items-center justify-center rounded-xl bg-[#0D3B2E] text-sm font-bold text-white transition hover:bg-[#1B4E3E] active:scale-[0.98]"
                    >
                        + Add to cart
                    </button>
                )}
            </div>
        </article>
    );
}

export default function Dashboard({ products, sellerStatus, courierStatus, rejectionNote, canRateSite, siteReview }: Props) {
    const isAdmin = useIsAdmin();
    const [category, setCategory] = useState('All');
    const query = new URLSearchParams(usePage().url.split('?')[1]).get('q') ?? ''; // typed in the top bar
    const [sort, setSort] = useState('newest');
    const [ready, setReady] = useState(true);
    const [preorder, setPreorder] = useState(true);
    const [page, setPage] = useState(1);
    const [maxPrice, setMaxPrice] = useState<number | null>(null); // null = any price
    const prices = products.map((p) => p.price);
    const lowest = prices.length ? Math.floor(Math.min(...prices)) : 0;
    const highest = prices.length ? Math.ceil(Math.max(...prices)) : 0;
    const top = useRef<HTMLDivElement>(null);
    // a new search, filter or sort starts again at page 1
    useEffect(() => setPage(1), [category, query, sort, ready, preorder, maxPrice]);
    const categories = ['All', ...Array.from(new Set(products.map((p) => p.category).filter(Boolean) as string[]))];
    const count = (c: string) => (c === 'All' ? products.length : products.filter((p) => p.category === c).length);

    const q = query.trim().toLowerCase();
    const shown = products.filter((p) => {
        const inCategory = category === 'All' || p.category === category;
        const matches = q === '' || [p.name, p.farmer, p.category].some((v) => (v ?? '').toLowerCase().includes(q));
        return inCategory && matches && (p.preorder ? preorder : ready) && (maxPrice === null || p.price <= maxPrice);
    });
    if (sort === 'low') shown.sort((a, b) => a.price - b.price);
    if (sort === 'high') shown.sort((a, b) => b.price - a.price);
    // coming harvests first (nearest date on top), then the ready ones (latest harvest on top)
    if (sort === 'soon')
        shown.sort((a, b) => {
            if (!!a.preorder !== !!b.preorder) return a.preorder ? -1 : 1;
            const order = (a.harvest_sort ?? '').localeCompare(b.harvest_sort ?? '');
            return a.preorder ? order : -order;
        });

    const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
    const current = Math.min(page, pages); // the list can get shorter while a later page is open
    const first = (current - 1) * PER_PAGE;
    const visible = shown.slice(first, first + PER_PAGE);
    const go = (n: number) => {
        setPage(n);
        top.current?.scrollIntoView({ block: 'start' });
    };
    const pageButton =
        'flex h-10 min-w-10 items-center justify-center rounded-xl px-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40';
    const plain = 'bg-[#E7F4E9] text-[#0D3B2E] enabled:hover:bg-[#22C55E] dark:bg-white/10 dark:text-white dark:enabled:hover:bg-white/20';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Home" />
            <OnboardingModal />

            <div className="flex flex-col gap-5">
                {!isAdmin && (
                    <div className="grid gap-5 lg:grid-cols-2 lg:[&>:only-child]:col-span-2">
                        {/* one role per account: no Sell card while a courier application waits, no courier card once applying to sell */}
                        {courierStatus !== 'pending' && <SellBanner status={sellerStatus} note={rejectionNote} />}
                        {!sellerStatus && <CourierBanner status={courierStatus} />}
                    </div>
                )}

                <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
                    {/* Filters */}
                    <aside aria-label="Filters" className="fl-panel space-y-4 p-4 lg:self-start">
                        <div className="flex items-center justify-between">
                            <h2 className="font-bold">Filter produce</h2>
                            <button
                                type="button"
                                onClick={() => {
                                    setCategory('All');
                                    if (query) router.get('/dashboard', {}, { preserveState: true, replace: true });
                                    setReady(true);
                                    setPreorder(true);
                                    setMaxPrice(null);
                                }}
                                className="text-sm font-semibold text-[#0D3B2E] hover:underline dark:text-[#22C55E]"
                            >
                                Reset
                            </button>
                        </div>
                        <fieldset>
                            <legend className="text-muted-foreground mb-1 text-xs font-bold tracking-wide uppercase">Harvest readiness</legend>
                            {[
                                { label: 'Ready now', on: ready, set: setReady, total: products.filter((p) => !p.preorder).length },
                                { label: 'Pre-order', on: preorder, set: setPreorder, total: products.filter((p) => p.preorder).length },
                            ].map((o) => (
                                <label key={o.label} className="flex h-9 cursor-pointer items-center gap-2.5 text-sm font-medium">
                                    <input
                                        type="checkbox"
                                        checked={o.on}
                                        onChange={(e) => o.set(e.target.checked)}
                                        className="h-4 w-4 accent-[#0D3B2E]"
                                    />
                                    <span className="flex-1">{o.label}</span>
                                    <span className="text-muted-foreground pr-3 text-xs">{o.total}</span>
                                </label>
                            ))}
                        </fieldset>
                        <div role="group" aria-label="Filter by category">
                            <p className="text-muted-foreground mb-2 text-xs font-bold tracking-wide uppercase">Categories</p>
                            <div className="flex gap-1 overflow-x-auto lg:flex-col">
                                {categories.map((c) => {
                                    const Icon = CATEGORY_ICONS[c] ?? Sprout;

                                    return (
                                        <button
                                            key={c}
                                            type="button"
                                            aria-pressed={c === category}
                                            onClick={() => setCategory(c)}
                                            className={`flex h-10 shrink-0 items-center justify-between gap-3 rounded-xl px-3 text-sm whitespace-nowrap transition ${
                                                c === category
                                                    ? 'bg-[#E7F4E9] font-bold text-[#0D3B2E] dark:bg-white/10 dark:text-[#22C55E]'
                                                    : 'font-medium hover:bg-[#F3FCF4] dark:hover:bg-white/5'
                                            }`}
                                        >
                                            <span className="flex items-center gap-2.5">
                                                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                                {c === 'All' ? 'All harvests' : c}
                                            </span>
                                            <span className="text-muted-foreground text-xs">{count(c)}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        {highest > lowest && (
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <label htmlFor="max-price" className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
                                        Max price (per unit)
                                    </label>
                                    <span className="text-sm font-bold text-[#0D3B2E] dark:text-[#22C55E]">
                                        {maxPrice === null ? 'Any' : `₱${maxPrice.toLocaleString()}`}
                                    </span>
                                </div>
                                <input
                                    id="max-price"
                                    type="range"
                                    min={lowest}
                                    max={highest}
                                    value={maxPrice ?? highest}
                                    onChange={(e) => setMaxPrice(Number(e.target.value) >= highest ? null : Number(e.target.value))}
                                    className="mt-2 h-6 w-full cursor-pointer accent-[#0D3B2E] dark:accent-[#22C55E]"
                                />
                                <div className="text-muted-foreground flex justify-between text-xs">
                                    <span>₱{lowest.toLocaleString()}</span>
                                    <span>₱{highest.toLocaleString()}</span>
                                </div>
                                <p className="text-muted-foreground mt-1 text-xs">Units differ per product (kg, piece, litre).</p>
                            </div>
                        )}
                    </aside>

                    <div ref={top} className="flex min-w-0 scroll-mt-32 flex-col gap-5 lg:scroll-mt-20">
                        {/* Heading + sort */}
                        <div className="fl-panel flex flex-wrap items-end justify-between gap-3 p-5">
                            <div>
                                <h1 className="fl-title">Shop</h1>
                                <p className="text-muted-foreground mt-1 text-sm">
                                    Browse harvests posted by local farmers and pre-order before they are picked.
                                </p>
                                {query && (
                                    <button
                                        type="button"
                                        onClick={() => router.get('/dashboard', {}, { preserveState: true, replace: true })}
                                        className="fl-chip mt-3"
                                    >
                                        Results for “{query}”
                                        <X className="h-4 w-4" aria-hidden="true" />
                                        <span className="sr-only">Clear search</span>
                                    </button>
                                )}
                            </div>
                            <label className="text-muted-foreground flex items-center gap-2 text-sm">
                                Sort by:
                                <select value={sort} onChange={(e) => setSort(e.target.value)} className="fl-input !h-10 !w-auto">
                                    <option value="newest">Newest</option>
                                    <option value="soon">Harvest: soonest first</option>
                                    <option value="low">Price: low to high</option>
                                    <option value="high">Price: high to low</option>
                                </select>
                            </label>
                        </div>

                        {/* Product grid */}
                        {shown.length === 0 ? (
                            <p className="fl-panel text-muted-foreground p-10 text-center text-sm">No products to show.</p>
                        ) : (
                            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                                {visible.map((p, i) => (
                                    <Reveal key={p.id} delay={(i % 3) * 80} className="h-full">
                                        <Post p={p} />
                                    </Reveal>
                                ))}
                            </div>
                        )}

                        {shown.length > 0 && (
                            <div className="fl-panel flex flex-wrap items-center justify-between gap-3 p-4">
                                <p className="text-muted-foreground text-sm" aria-live="polite">
                                    Showing{' '}
                                    <b className="text-[#0D3B2E] dark:text-white">
                                        {first + 1}–{first + visible.length}
                                    </b>{' '}
                                    of {shown.length} products
                                </p>
                                {pages > 1 && (
                                    <nav aria-label="Pages" className="flex flex-wrap gap-1.5">
                                        <button
                                            type="button"
                                            aria-label="Previous page"
                                            disabled={current === 1}
                                            onClick={() => go(current - 1)}
                                            className={`${pageButton} ${plain}`}
                                        >
                                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                        {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                                            <button
                                                key={n}
                                                type="button"
                                                aria-label={`Page ${n}`}
                                                aria-current={n === current ? 'page' : undefined}
                                                onClick={() => go(n)}
                                                className={`${pageButton} ${n === current ? 'bg-[#0D3B2E] text-white dark:bg-[#22C55E] dark:text-[#0D3B2E]' : plain}`}
                                            >
                                                {n}
                                            </button>
                                        ))}
                                        <button
                                            type="button"
                                            aria-label="Next page"
                                            disabled={current === pages}
                                            onClick={() => go(current + 1)}
                                            className={`${pageButton} ${plain}`}
                                        >
                                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </nav>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {canRateSite && <WebsiteReview saved={siteReview} />}
            </div>
        </AppLayout>
    );
}
