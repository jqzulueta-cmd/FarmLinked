import ProductPlaceholder from '@/components/product-placeholder';
import ReportButton from '@/components/report-button';
import { Reveal } from '@/components/reveal';
import { Stars } from '@/components/stars';
import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { CalendarDays, Heart, MessageCircle, Minus, Plus, ShieldCheck, ShoppingCart, Star, Store, Truck, UserCheck, UserPlus } from 'lucide-react';
import { useState } from 'react';

type Review = { rating: number; comment: string | null; created_at: string; reviewer: string };
type Seller = { rating: number; reviews: number; top: boolean } | null;

type UnitInfo = { unit: string; price: number; kg: number; max: number };

type Product = {
    id: number;
    name: string;
    description: string | null;
    category: string | null;
    unit: string; // main unit the price is based on
    price: number; // price per main unit
    stock: number; // in main units
    harvest_date: string | null;
    preorder: string | null;
    photo: string | null;
    farmer: string | null;
    posted: string;
    units: UnitInfo[];
};

const fmt = (n: number) => Math.round(n * 100) / 100;
const label = { fontFamily: "'Space Grotesk', ui-monospace, monospace" };

type Extra = { farmerId: number; seller: Seller; following: boolean; wished: boolean; reviewOrderId: number | null; reviews: Review[] };

export default function ProductShow({
    product,
    needKg,
    stepKm,
    farmerId,
    seller,
    following,
    wished,
    reviewOrderId,
    reviews,
}: { product: Product; needKg: number; stepKm: number } & Extra) {
    const me = usePage<SharedData>().props.auth.user;
    const own = me.id === farmerId; // sellers cannot buy their own product
    const admin = me.role === 'admin'; // admins moderate, they do not buy (the server refuses it too)
    const [stars, setStars] = useState(5);
    const [comment, setComment] = useState('');
    const [allReviews, setAllReviews] = useState(false);
    const shown = allReviews ? reviews : reviews.slice(0, 4);
    const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
    const breadcrumbs = [
        { title: 'Home', href: '/dashboard' },
        { title: product.name, href: `/products/${product.id}` },
    ];

    const [unit, setUnit] = useState<string>(product.units[0]?.unit ?? product.unit);
    const [qty, setQty] = useState(1);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const current = product.units.find((u) => u.unit === unit) ?? product.units[0];
    const soldOut = !current || current.max < 1;
    const maxQty = Math.max(1, current?.max ?? 1);
    const safeQty = Math.min(qty, maxQty);

    const totalKg = fmt(safeQty * (current?.kg ?? 0));
    const totalPrice = fmt(safeQty * (current?.price ?? 0));
    const pct = Math.min(100, Math.round((totalKg / needKg) * 100));
    const qualifies = totalKg >= needKg;

    // next = 'cart' stays in the cart, 'checkout' goes straight to the order review
    const send = (next: 'cart' | 'checkout') => {
        setError(null);
        router.post(
            '/cart',
            { product_id: product.id, unit, quantity: safeQty, next },
            {
                onStart: () => setBusy(true),
                onFinish: () => setBusy(false),
                onError: (e) => setError(e.quantity ?? 'Could not add to cart.'),
            },
        );
    };

    const chip =
        'inline-flex h-9 items-center gap-1.5 rounded-full border bg-white px-4 text-xs font-bold text-[#0D3B2E] transition hover:bg-[#EDF6EF] active:scale-[0.97] dark:bg-neutral-900 dark:text-white dark:hover:bg-neutral-800';
    const card = 'fl-panel border-[#E2E8DF] bg-white shadow-[0_8px_30px_-4px_rgba(13,59,46,0.06)] dark:border-white/10 dark:bg-neutral-900';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={product.name} />
            <div className="mx-auto grid w-full max-w-4xl items-start gap-4 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-5">
                {/* photo */}
                <Reveal from="left" className="lg:col-start-1 lg:row-start-1">
                    <div className="group fl-panel relative overflow-hidden border-[#E2E8DF] bg-[#E6EFE1] shadow-[0_8px_30px_-4px_rgba(13,59,46,0.08)] dark:border-white/10 dark:bg-neutral-800">
                        {product.photo ? (
                            <img
                                src={product.photo}
                                alt={product.name}
                                className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                        ) : (
                            <div className="aspect-[4/3] w-full">
                                <ProductPlaceholder category={product.category} />
                            </div>
                        )}
                        {product.category && (
                            <span className="absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-[#0D3B2E] shadow-sm backdrop-blur-md">
                                {product.category}
                            </span>
                        )}
                        {!admin && (
                            <button
                                type="button"
                                aria-pressed={wished}
                                aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
                                onClick={() => router.post(`/wishlist/${product.id}`, {}, { preserveScroll: true })}
                                className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md transition hover:scale-110 active:scale-95"
                            >
                                <Heart className={`h-5 w-5 ${wished ? 'fill-red-600 text-red-600' : 'text-neutral-600'}`} aria-hidden="true" />
                            </button>
                        )}
                        {product.harvest_date && (
                            <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-[#0D3B2E]/85 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                                <CalendarDays className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />{' '}
                                {product.preorder ? `Pre-order · ready on ${product.preorder}` : `Harvest ${product.harvest_date}`}
                            </span>
                        )}
                    </div>
                </Reveal>

                {/* details */}
                <div className="flex flex-col gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1">
                    <Reveal delay={60}>
                        <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-tight text-[#00241A] sm:text-4xl dark:text-white">
                            {product.name}
                        </h1>
                    </Reveal>

                    <Reveal delay={120} className="flex flex-wrap items-end justify-between gap-3">
                        <p className="text-4xl leading-none font-extrabold text-[#0D3B2E] dark:text-[#22C55E]" style={label}>
                            ₱{product.price.toLocaleString()}
                            <span className="text-muted-foreground ml-1.5 text-base font-semibold">/ {unitLabel(product.unit)}</span>
                        </p>
                        <span className="rounded-full bg-[#22C55E] px-3 py-1 text-xs font-bold text-[#3F4C00]">
                            {product.stock.toLocaleString()} {unitLabel(product.unit)} available
                        </span>
                    </Reveal>

                    {product.description && (
                        <Reveal delay={160}>
                            <p className="text-muted-foreground text-[15px] leading-7 whitespace-pre-line">{product.description}</p>
                        </Reveal>
                    )}

                    {/* buy box */}
                    <Reveal delay={200} className={`${card} space-y-4 p-4 sm:p-5`}>
                        <div>
                            <p className="text-muted-foreground mb-2 text-xs font-bold tracking-wider uppercase" style={label}>
                                Measurement
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {product.units.map((u) => (
                                    <button
                                        key={u.unit}
                                        type="button"
                                        disabled={u.max < 1}
                                        aria-pressed={u.unit === unit}
                                        onClick={() => {
                                            setUnit(u.unit);
                                            setQty(1);
                                        }}
                                        className={`rounded-full border px-4 py-2 text-sm capitalize transition active:scale-[0.97] disabled:opacity-40 ${
                                            u.unit === unit
                                                ? 'border-[#0D3B2E] bg-[#0D3B2E] font-bold text-white'
                                                : 'bg-white hover:border-[#0D3B2E] dark:bg-neutral-900'
                                        }`}
                                    >
                                        {unitLabel(u.unit)}
                                        <span
                                            className={`text-xs font-normal normal-case ${u.unit === unit ? 'text-white/80' : 'text-muted-foreground'}`}
                                        >
                                            {' '}
                                            · ₱{u.price.toLocaleString()}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <p className="text-muted-foreground mb-2 text-xs font-bold tracking-wider uppercase" style={label}>
                                Quantity
                            </p>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="inline-flex items-center rounded-full border bg-white dark:bg-neutral-900">
                                    <button
                                        type="button"
                                        aria-label="Less"
                                        onClick={() => setQty(Math.max(1, safeQty - 1))}
                                        className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-[#EDF6EF] active:scale-90 dark:hover:bg-neutral-800"
                                    >
                                        <Minus className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                    <span className="w-12 text-center text-lg font-bold" style={label} aria-live="polite">
                                        {safeQty}
                                    </span>
                                    <button
                                        type="button"
                                        aria-label="More"
                                        onClick={() => setQty(Math.min(maxQty, safeQty + 1))}
                                        className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-[#EDF6EF] active:scale-90 dark:hover:bg-neutral-800"
                                    >
                                        <Plus className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </div>
                                <p className="text-muted-foreground text-right text-sm">
                                    {safeQty} {unitLabel(unit)} = {totalKg} kg
                                    <span className="text-foreground block text-xl font-extrabold" style={label}>
                                        ₱{totalPrice.toLocaleString()}
                                    </span>
                                </p>
                            </div>
                        </div>

                        {/* delivery requirement progress */}
                        <div className="rounded-xl bg-[#EDF6EF] p-4 dark:bg-neutral-800">
                            <div className="flex items-center justify-between gap-2">
                                <p className="flex items-center gap-1.5 text-sm font-semibold">
                                    <Truck className="h-4 w-4" aria-hidden="true" /> Delivery requirement
                                </p>
                                <span
                                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${qualifies ? 'bg-[#22C55E] text-[#0D3B2E]' : 'bg-orange-100 text-orange-700'}`}
                                >
                                    {pct}%
                                </span>
                            </div>
                            <p className="mt-1 text-lg font-extrabold" style={label}>
                                {totalKg} / {needKg} kg
                            </p>
                            <div className="my-2 h-2 overflow-hidden rounded-full bg-white dark:bg-neutral-700">
                                <div
                                    className={`h-full origin-left rounded-full transition-transform duration-500 ease-out ${qualifies ? 'bg-[#0D3B2E]' : 'bg-orange-400'}`}
                                    style={{ transform: `scaleX(${pct / 100})` }}
                                />
                            </div>
                            <p className="text-sm">
                                {qualifies
                                    ? `You meet the ${needKg} kg minimum.`
                                    : `Add ${fmt(needKg - totalKg)} kg more for delivery, or choose pickup at checkout.`}{' '}
                                Delivery needs {needKg} kg for every {stepKm} km from the farm.
                            </p>
                        </div>

                        {own && (
                            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                                This is your own product. Manage it from your seller dashboard.
                            </p>
                        )}
                        {error && <p className="text-sm text-red-600">{error}</p>}

                        {admin ? (
                            <p className="rounded-xl bg-[#EDF6EF] p-3 text-sm text-[#0D3B2E] dark:bg-neutral-800 dark:text-white">
                                You are viewing this listing as an admin. Buying is turned off for admin accounts.
                            </p>
                        ) : (
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <button
                                    type="button"
                                    disabled={soldOut || busy || own}
                                    onClick={() => send('cart')}
                                    className="inline-flex h-12 shrink-0 items-center sm:flex-1 justify-center gap-2 rounded-full border-2 border-[#0D3B2E] text-sm font-bold text-[#0D3B2E] transition hover:bg-[#EDF6EF] active:scale-[0.98] disabled:opacity-50 dark:border-[#22C55E] dark:text-[#22C55E] dark:hover:bg-neutral-800"
                                >
                                    <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                                    {soldOut ? 'Out of stock' : 'Add to cart'}
                                </button>
                                <button
                                    type="button"
                                    disabled={soldOut || busy || own}
                                    onClick={() => send('checkout')}
                                    className="h-12 shrink-0 rounded-full bg-[#22C55E] sm:flex-1 text-sm font-bold text-[#0D3B2E] shadow-[0_10px_25px_rgba(209,240,71,0.25)] transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                                >
                                    Continue to payment
                                </button>
                            </div>
                        )}

                        <ul className="text-muted-foreground grid gap-2 border-t pt-4 text-xs sm:grid-cols-3">
                            <li className="flex items-center gap-1.5">
                                <Store className="h-4 w-4 text-[#0D3B2E] dark:text-[#22C55E]" aria-hidden="true" /> Verified farmer
                            </li>
                            <li className="flex items-center gap-1.5">
                                <ShieldCheck className="h-4 w-4 text-[#0D3B2E] dark:text-[#22C55E]" aria-hidden="true" /> Refund if something is wrong
                            </li>
                            <li className="flex items-center gap-1.5">
                                <Truck className="h-4 w-4 text-[#0D3B2E] dark:text-[#22C55E]" aria-hidden="true" /> Pickup or delivery
                            </li>
                        </ul>
                    </Reveal>
                </div>

                {/* seller: under the photo on wide screens, after the buy box on phones */}
                <Reveal delay={100} className={`${card} p-4 lg:col-start-1 lg:row-start-2`}>
                    <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#22C55E] text-sm font-bold text-[#0D3B2E]">
                            {(product.farmer ?? 'F').charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                                {product.farmer ?? 'Farmer'}
                                {seller?.top && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs text-neutral-900">Top seller</span>}
                            </p>
                            <p className="text-muted-foreground flex flex-wrap items-center gap-1.5 text-xs">
                                Posted {product.posted}
                                {seller && (
                                    <>
                                        <span aria-hidden="true">·</span>
                                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-label="Rating" /> {seller.rating} (
                                        {seller.reviews})
                                    </>
                                )}
                            </p>
                        </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                        {!admin && (
                            <button
                                type="button"
                                onClick={() => router.post(`/farmers/${farmerId}/follow`, {}, { preserveScroll: true })}
                                className={chip}
                            >
                                {following ? (
                                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                {following ? 'Following' : 'Follow'}
                            </button>
                        )}
                        <Link href={`/messages?with=${farmerId}`} className={chip}>
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> Message farmer
                        </Link>
                    </div>
                    {!own && !admin && (
                        <div className="mt-3 flex flex-wrap gap-4 border-t pt-3">
                            <ReportButton productId={product.id} sellerId={farmerId} />
                        </div>
                    )}
                </Reveal>
            </div>

            <section className="mx-auto mt-6 w-full max-w-4xl space-y-4 border-t pt-5" aria-labelledby="reviews-h">
                <Reveal className="flex flex-wrap items-center justify-between gap-3">
                    <h2 id="reviews-h" className="text-2xl font-bold">
                        Reviews
                    </h2>
                    {reviews.length > 0 && (
                        <div className="flex items-center gap-2">
                            <span className="text-3xl font-extrabold text-[#0D3B2E] dark:text-[#22C55E]" style={label}>
                                {avg.toFixed(1)}
                            </span>
                            <div>
                                <Stars value={avg} />
                                <p className="text-muted-foreground text-xs">
                                    {reviews.length} review{reviews.length === 1 ? '' : 's'}
                                </p>
                            </div>
                            {reviews.length > 4 && (
                                <button type="button" aria-expanded={allReviews} onClick={() => setAllReviews(!allReviews)} className={chip}>
                                    {allReviews ? 'See less' : 'See more'}
                                </button>
                            )}
                        </div>
                    )}
                </Reveal>

                {reviewOrderId && (
                    <Reveal>
                        <form
                            className={`${card} space-y-3 p-5`}
                            onSubmit={(e) => {
                                e.preventDefault();
                                router.post(
                                    '/reviews',
                                    { order_id: reviewOrderId, product_id: product.id, rating: stars, comment },
                                    { preserveScroll: true, onSuccess: () => setComment('') },
                                );
                            }}
                        >
                            <p className="text-sm font-semibold">You bought this. How was it?</p>
                            <Stars value={stars} onPick={setStars} size={26} />
                            <textarea
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                maxLength={1000}
                                rows={3}
                                placeholder="Write a short review (optional)"
                                aria-label="Review"
                                className="w-full rounded-xl border bg-transparent p-3 text-sm outline-none focus:border-[#0D3B2E]"
                            />
                            <button className="h-11 rounded-full bg-[#0D3B2E] px-6 text-sm font-bold text-[#22C55E] transition hover:bg-[#1B4E3E] active:scale-[0.98]">
                                Post review
                            </button>
                        </form>
                    </Reveal>
                )}

                {reviews.length === 0 ? (
                    <p className={`${card} text-muted-foreground p-6 text-center text-sm`}>No reviews yet. Be the first after you order.</p>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                        {shown.map((r, i) => (
                            <Reveal key={i} delay={(i % 2) * 70} className={`${card} p-4`}>
                                <div className="flex items-center gap-3">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#22C55E] text-sm font-bold text-[#0D3B2E]">
                                        {r.reviewer.charAt(0).toUpperCase()}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-bold">{r.reviewer}</p>
                                        <Stars value={r.rating} />
                                    </div>
                                    <span className="text-muted-foreground self-start text-xs">{new Date(r.created_at).toLocaleDateString()}</span>
                                </div>
                                {r.comment && <p className="mt-2 text-sm leading-6">{r.comment}</p>}
                            </Reveal>
                        ))}
                    </div>
                )}
            </section>
        </AppLayout>
    );
}
