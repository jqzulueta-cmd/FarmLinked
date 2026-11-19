import OnboardingModal from '@/components/onboarding-modal';
import { Reveal } from '@/components/reveal';
import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, Link, router } from '@inertiajs/react';
import ProductPlaceholder from '@/components/product-placeholder';
import { Stars } from '@/components/stars';
import { ArrowRight, CalendarDays, Heart, Search, Store } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs = [{ title: 'Home', href: '/dashboard' }];

type Product = {
    id: number;
    name: string;
    description: string | null;
    category: string | null;
    price: number; // price per main unit
    unit: string;
    stock: number;
    harvest_date: string | null;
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
    rejectionNote: string | null;
};

/* TOP BANNER: the Sell card (changes with the seller status) */
function SellBanner({ status, note }: { status: Props['sellerStatus']; note: string | null }) {
    let title = 'Want to sell your harvest?';
    let text = 'You need a valid ID, your farm name and address, the crops you grow, and (optional) a photo of your farm. An admin reviews every application.';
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

    return (
        <section className="flex flex-wrap items-center gap-4 rounded-[20px] bg-[#0D3B2E] px-5 py-4 text-white shadow-sm sm:px-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#D4F34A]/15 text-[#D4F34A]">
                <Store className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-[16rem] flex-1">
                <h2 className="text-[17px] leading-snug font-bold">{title}</h2>
                <p className="mt-0.5 text-sm leading-relaxed text-white/80">{text}</p>
            </div>
            <Link
                href={href}
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#D4F34A] px-6 text-sm font-bold text-[#0D3B2E] transition hover:brightness-95"
            >
                {button}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
        </section>
    );
}

/* FEED: one product card */
function Post({ p }: { p: Product }) {
    const farmer = p.farmer ?? 'Farmer';

    return (
        <article className="fl-card group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#E2E8DF] bg-white shadow-[0_8px_30px_-4px_rgba(13,59,46,0.06)] dark:border-white/10 dark:bg-neutral-900">
            {/* Photo (or a friendly placeholder) with the category tag */}
            <Link href={`/products/${p.id}`} aria-label={`View ${p.name}`} className="relative block h-44 shrink-0 bg-[#E6EFE1] dark:bg-neutral-800">
                {p.photo ? (
                    <img src={p.photo} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                ) : (
                    <ProductPlaceholder category={p.category} />
                )}
                {p.top_seller && <span className="absolute right-3 bottom-3 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-neutral-900 shadow-sm">Top seller</span>}
                {p.category && (
                    <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#0D3B2E] shadow-sm">{p.category}</span>
                )}
            </Link>
            <button
                type="button"
                aria-label={p.wished ? 'Remove from wishlist' : 'Save to wishlist'}
                aria-pressed={p.wished}
                onClick={() => router.post(`/wishlist/${p.id}`, {}, { preserveScroll: true })}
                className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm"
            >
                <Heart className={`h-4 w-4 ${p.wished ? 'fill-red-600 text-red-600' : 'text-neutral-600'}`} aria-hidden="true" />
            </button>

            <div className="flex flex-1 flex-col gap-3 p-4">
                {/* Who posted it */}
                <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D4F34A] text-sm font-bold text-[#0D3B2E]">
                        {farmer.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{farmer}</p>
                        <p className="text-xs text-muted-foreground">Posted {p.posted}</p>
                    </div>
                </div>

                {/* What they are selling */}
                <div>
                    <h3 className="text-lg leading-snug font-bold">{p.name}</h3>
                    {p.rating !== null && (
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Stars value={p.rating} /> {p.rating} ({p.reviews})
                        </p>
                    )}
                    {p.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>}
                </div>

                {p.harvest_date && (
                    <p className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        Harvest: {p.harvest_date}
                    </p>
                )}

                {/* Price, stock and button */}
                <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                    <p className="font-label text-[26px] leading-none font-extrabold text-[#0D3B2E] dark:text-[#D4F34A]">
                        ₱{p.price.toLocaleString()}
                        <span className="ml-1 text-sm font-normal text-muted-foreground">/ {unitLabel(p.unit)}</span>
                    </p>
                    {p.stock > 0 && <span className="rounded-full bg-[#D4F34A] px-2.5 py-1 text-xs font-bold text-[#3F4C00]">{p.stock} in stock</span>}
                </div>

                {p.mine ? (
                    <Link href="/farmer/products" className="flex h-11 items-center justify-center rounded-lg border-2 border-[#0D3B2E] text-sm font-bold text-[#0D3B2E] dark:border-[#D4F34A] dark:text-[#D4F34A]">
                        Your product · Manage
                    </Link>
                ) : (
                    <button
                        type="button"
                        onClick={() =>
                            router.post(
                                '/cart',
                                { product_id: p.id, unit: p.unit, quantity: 1, next: 'cart' },
                                { preserveScroll: true, onError: (e) => alert(e.quantity ?? 'Could not add to cart.') },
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

export default function Dashboard({ products, sellerStatus, rejectionNote }: Props) {
    const [category, setCategory] = useState('All');
    const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get('q') ?? '');
    const [sort, setSort] = useState('newest');
    const categories = ['All', ...Array.from(new Set(products.map((p) => p.category).filter(Boolean) as string[]))];

    const q = query.trim().toLowerCase();
    const shown = products.filter((p) => {
        const inCategory = category === 'All' || p.category === category;
        const matches = q === '' || [p.name, p.farmer, p.category].some((v) => (v ?? '').toLowerCase().includes(q));
        return inCategory && matches;
    });
    if (sort === 'low') shown.sort((a, b) => a.price - b.price);
    if (sort === 'high') shown.sort((a, b) => b.price - a.price);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Home" />
            <OnboardingModal />

            <div className="mx-auto flex w-full flex-col gap-5">
                {/* Heading */}
                <div>
                    <h1 className="text-4xl leading-tight font-extrabold tracking-tight text-[#0A3A28] dark:text-white">
                        Shop <span className="ml-2 text-base font-normal text-muted-foreground">{shown.length} items</span>
                    </h1>
                    <p className="mt-1 text-[15px] text-muted-foreground">Browse harvests posted by local farmers and pre-order before they are picked.</p>
                </div>

                {/* Sell card, now a slim banner */}
                <SellBanner status={sellerStatus} note={rejectionNote} />

                {/* Search + category filters */}
                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                    <label className="relative block w-full md:max-w-xs">
                        <span className="sr-only">Search produce or farmers</span>
                        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search produce or farmers"
                            className="h-11 w-full rounded-full border border-[#D2DECD] bg-white pr-4 pl-11 text-sm text-neutral-900 outline-none dark:border-white/15 dark:bg-neutral-900 dark:text-white dark:placeholder:text-neutral-400 focus:border-[#0D3B2E] focus:ring-2 focus:ring-[#D4F34A]"
                        />
                    </label>

                    {categories.length > 1 && (
                        <div role="group" aria-label="Filter by category" className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
                            {categories.map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    aria-pressed={c === category}
                                    onClick={() => setCategory(c)}
                                    className={`h-11 shrink-0 rounded-full border px-5 text-sm whitespace-nowrap transition ${
                                        c === category
                                            ? 'border-[#0D3B2E] bg-[#0D3B2E] font-bold text-white'
                                            : 'border-[#D2DECD] bg-white font-semibold hover:border-[#0D3B2E] dark:border-white/15 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-[#D4F34A]'
                                    }`}
                                >
                                    {c}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex items-center justify-between rounded-xl border bg-white px-4 py-2 text-sm text-muted-foreground dark:border-white/10 dark:bg-neutral-900">
                    <span>
                        Showing {shown.length} of {products.length}
                    </span>
                    <label className="flex items-center gap-2">
                        Sort:
                        <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-md border bg-white px-2 py-1 text-neutral-900 dark:bg-neutral-800 dark:text-white">
                            <option value="newest">Newest</option>
                            <option value="low">Price: low to high</option>
                            <option value="high">Price: high to low</option>
                        </select>
                    </label>
                </div>

                {/* Product grid */}
                {shown.length === 0 ? (
                    <p className="rounded-2xl border p-10 text-center text-sm text-muted-foreground">No products to show.</p>
                ) : (
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-5">
                        {shown.map((p, i) => (
                            <Reveal key={p.id} delay={(i % 3) * 80} className="h-full">
                                <Post p={p} />
                            </Reveal>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}