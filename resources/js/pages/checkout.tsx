import LocationMap from '@/components/location-map';
import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import PickupPoints, { type PickupPoint } from '@/components/pickup-points';
import type { FormEvent } from 'react';

const breadcrumbs = [
    { title: 'My Cart', href: '/cart' },
    { title: 'Checkout', href: '/checkout' },
];

type Item = {
    id: number;
    product_id: number;
    name: string;
    photo: string | null;
    unit: string;
    quantity: number;
    kg: number;
    unit_price: number;
    subtotal: number;
};

type Props = { items: Item[]; subtotal: number; totalKg: number; needKg: number; maxKm: number; farms: PickupPoint[]; onlinePayments: boolean };

const field = 'rounded-xl border bg-white text-sm text-neutral-900 outline-none focus:border-[#0D3B2E] dark:bg-neutral-800 dark:text-white';

const fmt = (n: number) => Math.round(n * 100) / 100;

export default function Checkout({ items, subtotal, totalKg, needKg, maxKm, farms, onlinePayments }: Props) {
    const me = usePage<{ auth: { user: { address?: string | null; phone?: string | null } } }>().props.auth.user;
    const qualifies = totalKg >= needKg;
    const pct = Math.min(100, Math.round((totalKg / needKg) * 100));

    const form = useForm({
        fulfillment: 'delivery',
        address: me.address ?? '', // saved during first-login setup, so returning buyers are not asked again
        phone: me.phone ?? '',
        payment_method: 'cod',
        lat: null as number | null,
        lng: null as number | null,
    });

    const errors = form.errors as Record<string, string | undefined>;
    const deliveryError = errors.delivery;
    const isPickup = form.data.fulfillment === 'pickup';
    const blocked = !isPickup && !qualifies; // delivery chosen but not enough kilos

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/checkout');
    };

    const fulfillments = [
        {
            value: 'delivery',
            title: 'Delivery',
            note: `We deliver within ${maxKm} km of the farm. Minimum ${needKg} kg.`,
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
            title: 'Online payment',
            note: 'Pay FarmLinked now and it is confirmed instantly. We hold it and release it to the farmer after your order is done.',
        },
    ];
    const methods = onlinePayments ? allMethods : allMethods.filter((m) => m.value === 'cod');

    const card = (on: boolean) =>
        `flex cursor-pointer gap-3 rounded-xl border p-4 ${
            on ? 'border-[#0D3B2E] bg-[#D4F34A]/40 dark:bg-[#D4F34A]/10' : 'hover:bg-neutral-50 dark:hover:bg-neutral-800'
        }`;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Checkout" />
            <form onSubmit={submit} className="mx-auto grid w-full max-w-5xl gap-4 p-4 lg:grid-cols-[1fr_340px]">
                <div className="flex flex-col gap-4">
                    <h1 className="text-2xl font-bold text-[#0D3B2E] dark:text-white">Checkout</h1>

                    {/* 1. review */}
                    <section className="space-y-3 rounded-2xl border p-4">
                        <div className="flex items-center justify-between">
                            <h2 className="font-semibold">1. Review your order</h2>
                            <Link href="/cart" className="text-sm font-semibold text-[#0D3B2E] underline dark:text-[#D4F34A]">
                                Edit cart
                            </Link>
                        </div>

                        <ul className="divide-y">
                            {items.map((i) => (
                                <li key={i.id} className="flex gap-3 py-3">
                                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-800">
                                        {i.photo && <img src={i.photo} alt={i.name} className="h-full w-full object-cover" />}
                                    </div>
                                    <div className="flex flex-1 flex-col justify-between sm:flex-row sm:items-center">
                                        <div>
                                            <p className="font-semibold">{i.name}</p>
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
                    <section className="space-y-3 rounded-2xl border p-4">
                        <h2 className="font-semibold">2. Delivery or pickup</h2>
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
                        {blocked && (
                            <p className="rounded-xl bg-orange-50 p-3 text-xs text-orange-700">
                                Delivery needs at least {needKg} kg. You have {fmt(totalKg)} kg. Add {fmt(needKg - totalKg)} kg more, or choose pickup.{' '}
                                <Link href="/dashboard" className="font-semibold underline">
                                    Add more products
                                </Link>
                            </p>
                        )}
                    </section>

                    {/* 3. details */}
                    <section className="space-y-3 rounded-2xl border p-4">
                        <h2 className="font-semibold">3. {isPickup ? 'Contact details' : 'Delivery details'}</h2>

                        {isPickup ? (
                            <>
                                <PickupPoints points={farms} />
                            </>
                        ) : (
                            <div className="space-y-3">
                                <LocationMap onAddress={(a) => form.setData('address', a)} onPin={(lat, lng) => form.setData((d) => ({ ...d, lat, lng }))} />
                                {form.data.lat === null && (
                                    <p className="text-xs text-muted-foreground">Pin your location on the map (tap it or use your location) so we can check the {maxKm} km delivery limit.</p>
                                )}
                                <label className="text-sm">Delivery address</label>
                                <textarea
                                    value={form.data.address}
                                    onChange={(e) => form.setData('address', e.target.value)}
                                    rows={3}
                                    className={`mt-1 w-full p-3 ${field}`}
                                    placeholder="House no., street, barangay, city, province"
                                />
                                {form.errors.address && <p className="text-sm text-red-600">{form.errors.address}</p>}
                            </div>
                        )}

                        <div>
                            <label className="text-sm">Phone number</label>
                            <input
                                value={form.data.phone}
                                onChange={(e) => form.setData('phone', e.target.value)}
                                className={`mt-1 h-11 w-full px-3 ${field}`}
                                placeholder="09xx xxx xxxx"
                            />
                            {form.errors.phone && <p className="text-sm text-red-600">{form.errors.phone}</p>}
                        </div>
                    </section>

                    {/* 4. payment */}
                    <section className="space-y-3 rounded-2xl border p-4">
                        <h2 className="font-semibold">4. Payment method</h2>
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
                        {form.errors.payment_method && <p className="text-sm text-red-600">{form.errors.payment_method}</p>}
                    </section>
                </div>

                {/* summary */}
                <aside className="h-fit space-y-3 rounded-2xl border p-4 lg:sticky lg:top-4">
                    <h2 className="font-semibold">Order summary</h2>

                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Items ({items.length})</span>
                        <span>₱{subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between border-t pt-3">
                        <span className="text-sm text-muted-foreground">Total</span>
                        <span className="text-xl font-bold">₱{subtotal.toLocaleString()}</span>
                    </div>

                    {/* delivery requirement: ONLY shown when delivery is selected */}
                    {isPickup ? (
                        <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">Pickup: no minimum kilos needed. You can place your order.</p>
                    ) : (
                        <div className="rounded-xl border p-3">
                            <p className="text-sm font-semibold">Delivery requirement progress</p>
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-xl font-bold">
                                    {fmt(totalKg)} / {needKg} kg
                                </p>
                                <span
                                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                        qualifies ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                                    }`}
                                >
                                    {pct}%
                                </span>
                            </div>
                            <div className="my-2 h-2 rounded-full bg-neutral-200 dark:bg-neutral-700">
                                <div className="h-2 rounded-full bg-green-600" style={{ width: `${pct}%` }} />
                            </div>
                            <p className="text-sm">
                                {qualifies ? 'You qualify for delivery!' : `Add ${fmt(needKg - totalKg)} kg more to qualify for delivery!`}
                            </p>
                        </div>
                    )}

                    {deliveryError && <p className="text-sm text-red-600">{deliveryError}</p>}

                    <button
                        type="submit"
                        disabled={form.processing || blocked}
                        className="w-full rounded-full bg-[#D4F34A] py-3 text-sm font-bold text-[#0D3B2E] hover:brightness-95 disabled:opacity-50"
                    >
                        {form.processing
                            ? 'Placing order...'
                            : form.data.payment_method === 'online'
                              ? 'Place order & pay online'
                              : isPickup
                                ? 'Place pickup order'
                                : 'Place order (pay on delivery)'}
                    </button>

                    {blocked && <p className="text-center text-xs text-muted-foreground">Add more kilos or switch to pickup to place your order.</p>}

                    <Link href="/cart" className="block text-center text-sm underline">
                        Back to cart
                    </Link>
                </aside>
            </form>
        </AppLayout>
    );
}