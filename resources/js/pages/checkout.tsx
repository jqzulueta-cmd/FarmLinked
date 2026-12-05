import LocationMap from '@/components/location-map';
import { deliveryFee, distanceKm, needKg as kgFor, type Drop } from '@/lib/delivery';
import Star from '@/components/required-star';
import AppLayout from '@/layouts/app-layout';
import { phoneDigits } from '@/lib/limits';
import { unitLabel } from '@/lib/units';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { Info } from 'lucide-react';
import PickupPoints, { type PickupPoint } from '@/components/pickup-points';
import { useRef, type FormEvent } from 'react';

const breadcrumbs = [
    { title: 'My Cart', href: '/cart' },
    { title: 'Checkout', href: '/checkout' },
];

type Item = {
    id: number;
    product_id: number;
    name: string;
    photo: string | null;
    preorder: string | null;
    unit: string;
    quantity: number;
    kg: number;
    unit_price: number;
    subtotal: number;
};

type Props = { items: Item[]; subtotal: number; deliveryKg: number; deliveryFrom: string | null; needKg: number; drops: Drop[]; farms: PickupPoint[]; onlinePayments: boolean; split: boolean; feeRates: { fee_base: number; fee_per_km: number } };

const field = 'rounded-xl border bg-white text-sm text-neutral-900 outline-none focus:border-[#0D3B2E] dark:bg-neutral-800 dark:text-white';

const panel = 'fl-panel p-5 shadow-[0_8px_30px_-4px_rgba(13,59,46,0.06)] dark:bg-neutral-900';
const heading = 'border-b pb-3 text-lg font-bold';

const channels = [
    { value: 'gcash', title: 'GCash' },
    { value: 'maya', title: 'Maya' },
    { value: 'card', title: 'Credit / debit card' },
    { value: 'bank', title: 'Bank transfer' },
];

const fmt = (n: number) => Math.round(n * 100) / 100;

export default function Checkout({ items, subtotal, deliveryKg: totalKg, deliveryFrom, needKg, drops, farms, onlinePayments, split, feeRates }: Props) {
    const me = usePage<{ auth: { user: { address?: string | null; phone?: string | null; landmark?: string | null; address_lat?: number | null; address_lng?: number | null } } }>().props.auth.user;
    // saved delivery details; an address without a pin cannot be used, the pin is what checks the distance
    const saved = me.address_lat != null && me.address_lng != null;
    const qualifies = totalKg >= needKg;

    const form = useForm({
        fulfillment: 'delivery',
        address: me.address ?? '', // the map pin fills it; the buyer can type or change it
        landmark: me.landmark ?? '',
        phone: me.phone ?? '',
        payment_method: 'cod',
        channel: 'gcash', // only used for online payment
        lat: saved ? Number(me.address_lat) : (null as number | null),
        lng: saved ? Number(me.address_lng) : (null as number | null),
        save_default: false as boolean,
    });

    const typed = useRef(Boolean(me.address) && !saved); // text the buyer typed is never replaced by the map
    const errors = form.errors as Record<string, string | undefined>;
    const deliveryError = errors.delivery;
    const isPickup = form.data.fulfillment === 'pickup';
    // kilos needed for the distance between the pin and each farm; the part that is short by the most comes first
    const { lat, lng } = form.data;
    const trips = lat === null || lng === null ? [] : drops
        .flatMap((d) => {
            if (d.lat === null || d.lng === null) return [];
            const km = distanceKm(lat, lng, d.lat, d.lng);
            return [{ ...d, km, need: kgFor(d.minKg, d.stepKm, km) }];
        })
        .sort((a, b) => b.need - b.kg - (a.need - a.kg));
    const trip = trips[0];
    const short = trip ? Math.max(0, trip.need - trip.kg) : 0;
    const unpinned = drops.find((d) => d.lat === null || d.lng === null); // no farm pin, no distance, pickup only
    // one fee per farm (a farm in both the ready and the pre-order part is charged once); known once the buyer's pin is set
    const fee = isPickup || lat === null || lng === null ? 0 : [...new Map(trips.map((t) => [`${t.from}|${t.lat}|${t.lng}`, t])).values()].reduce((sum, t) => sum + deliveryFee(t.km, feeRates), 0);
    const total = subtotal + fee;
    const blocked = !isPickup && (!qualifies || (lat !== null && (short > 0 || Boolean(unpinned)))); // delivery chosen but not allowed

    // what is still empty for this order; the server checks the order again
    const missing = [
        !isPickup && form.data.lat === null && 'your pin on the map',
        !isPickup && !form.data.address.trim() && 'delivery address',
        !isPickup && !form.data.landmark.trim() && 'house no. and landmark',
        form.data.phone.length !== 11 && '11-digit phone number',
    ].filter(Boolean) as string[];

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (missing.length) return;
        // one address line for the seller and courier; empty without a pinned address, so the server asks for it
        form.transform(({ landmark, ...d }) => ({
            ...d,
            address: d.address ? [landmark.trim(), d.address].filter(Boolean).join(', ').slice(0, 500) : '',
            landmark: landmark.trim(),
            pin_address: d.address,
        }));
        form.post('/checkout');
    };

    const fulfillments = [
        {
            value: 'delivery',
            title: 'Delivery',
            note: drops.length === 1 ? `Farther places need more kilos: ${needKg} kg for every ${drops[0].stepKm} km from the farm.` : `Minimum ${needKg} kg. Farther places need more kilos.`,
        },
        {
            value: 'pickup',
            title: 'Pickup',
            note: 'You pick up your order at the farm. No minimum kilos.',
        },
    ];

    const allMethods = [
        {
            value: 'cod',
            title: isPickup ? 'Pay when you pick up' : 'Cash on delivery',
            note: isPickup ? 'Pay in cash to the farmer at pickup.' : 'Pay in cash when your order arrives.',
        },
        {
            value: 'online',
            title: 'Online payment (demo)',
            note: 'GCash, Maya, card or bank on a test page. No real money moves. FarmLinked "holds" it until your order is done.',
        },
    ];
    const methods = onlinePayments ? allMethods : allMethods.filter((m) => m.value === 'cod');

    const card = (on: boolean) =>
        `flex cursor-pointer gap-3 rounded-xl border p-4 ${
            on ? 'border-[#0D3B2E] bg-[#22C55E]/40 dark:bg-[#22C55E]/10' : 'hover:bg-neutral-50 dark:hover:bg-neutral-800'
        }`;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Checkout" />
            <form onSubmit={submit} className="grid w-full items-start gap-5 lg:grid-cols-[1fr_360px]">
                <h1 className="lg:col-span-2 fl-title">Checkout</h1>
                <div className="flex flex-col gap-4">

                    {/* 1. review */}
                    <section className={`${panel} space-y-4`}>
                        <div className="flex items-center justify-between border-b pb-3">
                            <h2 className="text-lg font-bold">1. Review your order</h2>
                            <Link href="/cart" className="text-sm font-semibold text-[#0D3B2E] underline dark:text-[#22C55E]">
                                Edit cart
                            </Link>
                        </div>

                        {split && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Your ready items and pre-order items will be 2 separate orders, so you can get the ready ones first.</p>}

                        <ul className="divide-y">
                            {items.map((i) => (
                                <li key={i.id} className="flex gap-3 py-3">
                                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-800">
                                        {i.photo && <img src={i.photo} alt={i.name} className="h-full w-full object-cover" />}
                                    </div>
                                    <div className="flex flex-1 flex-col justify-between sm:flex-row sm:items-center">
                                        <div>
                                            <p className="font-semibold">{i.name}</p>
                                            {i.preorder && <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">Pre-order · ready on {i.preorder}</p>}
                                            <p className="text-xs text-muted-foreground">
                                                ₱{i.unit_price.toLocaleString()} / {unitLabel(i.unit)} · {i.quantity} {unitLabel(i.unit)} = {fmt(i.kg)} kg
                                            </p>
                                        </div>
                                        <p className="font-bold">₱{i.subtotal.toLocaleString()}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>

                    {/* 2. delivery or pickup */}
                    <section className={`${panel} space-y-4`}>
                        <h2 className={heading}>2. Delivery or pickup</h2>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {fulfillments.map((f) => (
                                <label key={f.value} className={card(form.data.fulfillment === f.value)}>
                                    <input
                                        type="radio"
                                        name="fulfillment"
                                        value={f.value}
                                        checked={form.data.fulfillment === f.value}
                                        onChange={() => form.setData('fulfillment', f.value)}
                                        className="mt-1"
                                    />
                                    <span>
                                        <span className="block text-sm font-semibold">{f.title}</span>
                                        <span className="block text-xs text-muted-foreground">{f.note}</span>
                                    </span>
                                </label>
                            ))}
                        </div>

                        {/* only when delivery is chosen and the kilos are not enough */}
                        {blocked && !qualifies && (
                            <div className="flex gap-2 rounded-xl bg-orange-50 p-3 text-xs text-orange-700">
                                <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <p>
                                    Delivery needs at least {needKg} kg{deliveryFrom ? ` from ${deliveryFrom}` : ''}. You have {fmt(totalKg)} kg. Add {fmt(needKg - totalKg)} kg more, or choose pickup.
                                    <Link href="/dashboard" className="mt-1 block font-semibold underline">
                                        Add more products
                                    </Link>
                                </p>
                            </div>
                        )}
                    </section>

                    {/* 3. details */}
                    <section className={`${panel} space-y-4`}>
                        <h2 className={heading}>3. {isPickup ? 'Contact details' : 'Delivery details'}</h2>

                        {isPickup ? (
                            <>
                                <PickupPoints points={farms} />
                            </>
                        ) : (
                            <div className="space-y-3">
                                {saved && <p className="rounded-xl bg-green-50 p-3 text-xs text-green-700">Filled in from your saved details. Change anything if this order goes somewhere else.</p>}
                                <LocationMap
                                    initial={form.data.lat !== null && form.data.lng !== null ? { lat: form.data.lat, lng: form.data.lng } : null}
                                    onAddress={(a) => {
                                        if (!typed.current) form.setData((d) => ({ ...d, address: a }));
                                    }}
                                    // a new pin drops the old map address until the new one is found, never typed text
                                    onPin={(lat, lng) => form.setData((d) => ({ ...d, lat, lng, address: typed.current ? d.address : '' }))}
                                />
                                {form.data.lat === null && (
                                    <p className="text-xs text-muted-foreground">Tap the map once to pin your place, so we can measure the distance. Using your current location is optional.</p>
                                )}
                                {trip && !unpinned && (
                                    <p role="status" className={`rounded-xl p-3 text-sm ${short > 0 ? 'bg-orange-50 text-orange-700' : 'bg-green-50 text-green-700'}`}>
                                        You are {Math.round(trip.km)} km from {trip.from} (straight line), so delivery needs {fmt(trip.need)} kg.{' '}
                                        {short > 0 ? `You have ${fmt(trip.kg)} kg. Add ${fmt(short)} kg more, or choose pickup.` : `Your ${fmt(trip.kg)} kg is enough. The seller can still accept or reject the order.`}
                                    </p>
                                )}
                                {unpinned && <p className="rounded-xl bg-orange-50 p-3 text-sm text-orange-700">{unpinned.from} has not pinned their farm yet, so only pickup is available.</p>}
                                <label className="block text-sm">
                                    Delivery address
                                    <Star />
                                    <textarea
                                        required
                                        value={form.data.address}
                                        onChange={(e) => {
                                            typed.current = e.target.value.trim() !== '';
                                            form.setData('address', e.target.value);
                                        }}
                                        rows={3}
                                        className={`mt-1 w-full p-3 ${field}`}
                                        placeholder="Type your house, street, barangay and city, or pin the map to fill this"
                                    />
                                </label>
                                {form.errors.address && <p className="text-sm text-red-600">{form.errors.address}</p>}
                            </div>
                        )}

                        <div className={`grid gap-3 ${isPickup ? '' : 'sm:grid-cols-2'}`}>
                            {!isPickup && (
                                <div>
                                    <label htmlFor="landmark" className="text-sm">
                                        House no. and landmark
                                        <Star />
                                    </label>
                                    <input
                                        id="landmark"
                                        value={form.data.landmark}
                                        onChange={(e) => form.setData('landmark', e.target.value)}
                                        required
                                        maxLength={150}
                                        className={`mt-1 h-11 w-full px-3 ${field}`}
                                        placeholder="e.g. Blk 2 Lot 5, beside the chapel"
                                    />
                                </div>
                            )}
                            <div>
                                <label htmlFor="phone" className="text-sm">
                                    Phone number
                                    <Star />
                                </label>
                                <input
                                    id="phone"
                                    required
                                    value={form.data.phone}
                                    onChange={(e) => form.setData('phone', phoneDigits(e.target.value))}
                                    type="tel"
                                    inputMode="numeric"
                                    className={`mt-1 h-11 w-full px-3 ${field}`}
                                    placeholder="09xx xxx xxxx"
                                />
                                {form.errors.phone && <p className="text-sm text-red-600">{form.errors.phone}</p>}
                            </div>
                        </div>

                        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                            <input type="checkbox" className="h-5 w-5 shrink-0 accent-[#0D3B2E]" checked={form.data.save_default} onChange={(e) => form.setData('save_default', e.target.checked)} />
                            {isPickup ? 'Save this phone number for next time' : 'Save these as my default delivery details'}
                        </label>
                    </section>

                    {/* 4. payment */}
                    <section className={`${panel} space-y-4`}>
                        <h2 className={heading}>4. Payment method</h2>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {methods.map((m) => (
                                <label key={m.value} className={card(form.data.payment_method === m.value)}>
                                    <input
                                        type="radio"
                                        name="payment_method"
                                        value={m.value}
                                        checked={form.data.payment_method === m.value}
                                        onChange={() => form.setData('payment_method', m.value)}
                                        className="mt-1"
                                    />
                                    <span>
                                        <span className="block text-sm font-semibold">{m.title}</span>
                                        <span className="block text-xs text-muted-foreground">{m.note}</span>
                                    </span>
                                </label>
                            ))}
                        </div>
                        {form.data.payment_method === 'online' && (
                            <div className="space-y-2">
                                <p className="text-sm font-semibold">Pay with</p>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    {channels.map((c) => (
                                        <label key={c.value} className={`${card(form.data.channel === c.value)} items-center !p-3`}>
                                            <input type="radio" name="channel" value={c.value} checked={form.data.channel === c.value} onChange={() => form.setData('channel', c.value)} />
                                            <span className="text-sm font-semibold">{c.title}</span>
                                        </label>
                                    ))}
                                </div>
                                <p className="text-xs text-muted-foreground">You confirm on the FarmLinked Pay sandbox page next. No real money is charged.</p>
                            </div>
                        )}
                        {form.errors.payment_method && <p className="text-sm text-red-600">{form.errors.payment_method}</p>}
                    </section>
                </div>

                {/* summary */}
                <aside className={`${panel} h-fit space-y-4 lg:sticky lg:top-20`}>
                    <h2 className={heading}>Order summary</h2>

                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Items ({items.length})</span>
                        <span>₱{subtotal.toLocaleString()}</span>
                    </div>
                    {!isPickup && (
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Delivery fee</span>
                            <span>{lat === null ? 'Pin your location' : `₱${fee.toLocaleString()}`}</span>
                        </div>
                    )}
                    <div className="flex justify-between border-t pt-3">
                        <span className="text-sm text-muted-foreground">Total</span>
                        <span className="text-xl font-bold">₱{total.toLocaleString()}</span>
                    </div>

                    {/* delivery progress lives in the cart; section 2 above warns if the kilos are short */}
                    {isPickup && <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">Pickup: no minimum kilos needed. You can place your order.</p>}

                    {deliveryError && <p className="text-sm text-red-600">{deliveryError}</p>}

                    <button
                        type="submit"
                        disabled={form.processing || blocked || missing.length > 0}
                        aria-describedby={missing.length ? 'still-needed' : undefined}
                        className="w-full rounded-full bg-[#22C55E] py-3 text-sm font-bold text-[#0D3B2E] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {form.processing
                            ? 'Placing order...'
                            : form.data.payment_method === 'online'
                              ? `Pay ₱${total.toLocaleString()} & place order`
                              : isPickup
                                ? 'Place pickup order'
                                : 'Place order (pay on delivery)'}
                    </button>

                    {missing.length > 0 && (
                        <p id="still-needed" className="text-center text-xs text-muted-foreground">
                            Still needed: {missing.join(', ')}.
                        </p>
                    )}

                    {blocked && <p className="text-center text-xs text-muted-foreground">{unpinned && qualifies ? 'Switch to pickup to place your order.' : 'Add more kilos or switch to pickup to place your order.'}</p>}

                    <Link href="/cart" className="block text-center text-sm underline">
                        Back to cart
                    </Link>
                </aside>
            </form>
        </AppLayout>
    );
}