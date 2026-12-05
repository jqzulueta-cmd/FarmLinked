import { confirmAsk } from '@/lib/ask';
import { Page } from '@/components/admin-ui';
import { directionsUrl } from '@/lib/directions';
import { Head, router, useForm } from '@inertiajs/react';
import { MapPin } from 'lucide-react';
import { useState } from 'react';

const FIRST = 5; // log entries shown before "See more"

type Payout = {
    id: number;
    order: string;
    buyer: string | null;
    seller: string | null;
    gross: number;
    commission: number;
    net: number;
    mode: 'release' | 'collect';
    status: string;
    fulfillment: 'pending' | 'confirmed' | 'shipped';
    reference: string | null;
    when: string;
    pickup: { address: string | null; note: string | null } | null;
    payout_account: { method: string; name: string; number: string } | null;
};

// refund_to: null = not a refund, false = refund but the buyer has no account saved
type Log = { id: number; order: string; event: string; amount: number | null; note: string | null; when: string; refund_to: { method: string; name: string; number: string } | false | null };

type Props = {
    stats: { volume: number; owed: number; earned: number; held: number; inprogress: number };
    pending: Payout[];
    history: Payout[];
    log: Log[];
    feeRates: { fee_base: number; fee_per_km: number };
};

const peso = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const steps = ['pending', 'confirmed', 'shipped'];

const events: Record<string, string> = {
    order_placed: 'Order placed',
    payment_secured: 'Payment received',
    billing_statement: 'Billing statement',
    payment_held: 'Payment held',
    seller_rejected: 'Seller rejected',
    seller_removed: 'Seller suspended or removed',
    order_expired: 'Expired (seller did not accept)',
    delivery_failed: 'Delivery failed',
    courier_delivered: 'Courier delivered',
    courier_changed: 'Courier changed',
    seller_accepted: 'Seller accepted',
    seller_shipped: 'Seller shipped / ready',
    buyer_confirmed: 'Buyer confirmed receipt',
        payout_released: 'Seller paid',
    commission_earned: 'Commission earned',
    commission_collected: 'Cash commission collected',
    refund_issued: 'Buyer refunded',
    refund_recorded: 'Cash refund recorded',
    payout_reversed: 'Seller payment reversed',
    commission_reversed: 'Commission reversed',
    order_cancelled: 'Order cancelled',
    cancel_requested: 'Cancellation requested',
    cancel_approved: 'Cancellation approved by seller',
    cancel_declined: 'Cancellation declined by seller',
    dispute_opened: 'Dispute opened',
    dispute_escalated: 'Dispute sent to admin',
    dispute_refunded: 'Dispute: refunded',
    dispute_rejected: 'Dispute: no refund',
};

function Steps({ value }: { value: string }) {
    const at = steps.indexOf(value);
    return (
        <div className="flex items-center gap-1.5">
            {steps.map((s, i) => (
                <span key={s} className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${i <= at ? 'bg-[#0D3B2E] text-[#22C55E]' : 'bg-muted text-muted-foreground'}`}>
                    {s}
                </span>
            ))}
        </div>
    );
}

/** Delivery fee = base + per km from the farm to the buyer, charged once per farm; new orders only. */
function FeeRates({ rates }: { rates: Props['feeRates'] }) {
    const form = useForm({ fee_base: String(rates.fee_base), fee_per_km: String(rates.fee_per_km) });
    const input = 'fl-input !w-28';

    return (
        <section aria-labelledby="fee-h" className="fl-panel space-y-3 p-5">
            <div>
                <h2 id="fee-h" className="font-bold">Delivery fee</h2>
                <p className="text-sm text-muted-foreground">Added at checkout for delivery orders, once per farm. It goes to the seller with the sale and carries no commission.</p>
            </div>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    form.post('/admin/delivery-fee', { preserveScroll: true });
                }}
                className="flex flex-wrap items-end gap-3 text-sm"
            >
                <label className="grid gap-1">
                    <span className="font-semibold">Base (₱)</span>
                    <input className={input} type="number" min="0" max="5000" step="1" required value={form.data.fee_base} onChange={(e) => form.setData('fee_base', e.target.value)} />
                </label>
                <label className="grid gap-1">
                    <span className="font-semibold">Per km (₱)</span>
                    <input className={input} type="number" min="0" max="500" step="0.5" required value={form.data.fee_per_km} onChange={(e) => form.setData('fee_per_km', e.target.value)} />
                </label>
                <button type="submit" disabled={form.processing} className="h-11 rounded-full bg-[#0D3B2E] px-5 font-semibold text-white disabled:opacity-60">
                    Save
                </button>
                {form.recentlySuccessful && <span className="text-green-700">Saved</span>}
                {(form.errors.fee_base || form.errors.fee_per_km) && <span className="text-red-600">{form.errors.fee_base ?? form.errors.fee_per_km}</span>}
            </form>
            <p className="text-xs text-muted-foreground">Example: 12 km away = ₱{Math.round(Number(form.data.fee_base || 0) + Number(form.data.fee_per_km || 0) * 12)}.</p>
        </section>
    );
}

export default function Payments({ stats, pending, history, log, feeRates }: Props) {
    const [shown, setShown] = useState(FIRST);

    const collect = async (p: Payout) => {
        if (await confirmAsk({ title: 'Mark commission as collected?', message: `${peso(p.commission)} from ${p.seller}`, action: 'Mark collected' })) {
            router.post(`/admin/payouts/${p.id}/collect`, {}, { preserveScroll: true });
        }
    };

    const stat = 'rounded-2xl border bg-white p-4';

    return (
        <>
            <Head title="Transactions" />
            <Page title="Transactions" subtitle={`Buyers pay online and FarmLinked holds the money. When the buyer confirms receipt, 95% goes to the seller and FarmLinked keeps 5%. If the buyer reports a problem, the money stays held until the dispute is decided.`}>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-[#0D3B2E] bg-[#0D3B2E] p-4 text-white">
                        <p className="text-xs text-white/70">Profit earned (5% commission)</p>
                        <p className="text-2xl font-bold text-[#22C55E]">{peso(stats.earned)}</p>
                    </div>
                    <div className={stat}>
                        <p className="text-xs text-muted-foreground">Sales volume</p>
                        <p className="text-2xl font-bold">{peso(stats.volume)}</p>
                    </div>
                    <div className={stat}>
                        <p className="text-xs text-muted-foreground">Held for {stats.inprogress} order(s) in progress</p>
                        <p className="text-2xl font-bold">{peso(stats.held)}</p>
                    </div>
                    <div className={stat}>
                        <p className="text-xs text-muted-foreground">Commission owed (cash orders)</p>
                        <p className="text-2xl font-bold">{peso(stats.owed)}</p>
                    </div>
                </div>

                <section className="space-y-3">
                    <h2 className="font-semibold">Orders in progress ({pending.length})</h2>
                    {pending.length === 0 ? (
                        <p className="rounded-2xl border bg-white p-6 text-center text-sm text-muted-foreground">Nothing in progress.</p>
                    ) : (
                        pending.map((p) => (
                            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-4">
                                <div className="space-y-1.5 text-sm">
                                    <p className="font-semibold">
                                        {p.order} · {p.buyer ?? 'Buyer'} → {p.seller ?? 'Seller'}
                                    </p>
                                    <Steps value={p.fulfillment} />
                                    <p className="text-xs text-muted-foreground">
                                        Sale {peso(p.gross)} · commission {peso(p.commission)} · seller gets {peso(p.net)} · {p.when}
                                    </p>
                                    {p.pickup && (
                                        <p className="flex flex-wrap items-center gap-1.5 text-xs">
                                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                            Pickup: {p.pickup.address ?? 'seller has not set a meet-up point'}
                                            {p.pickup.note ? ` (${p.pickup.note})` : ''}
                                            {p.pickup.address && (
                                                <a href={directionsUrl(p.pickup.address)} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                                                    Get directions
                                                </a>
                                            )}
                                        </p>
                                    )}
                                    <p className="text-xs text-muted-foreground">
                                        {p.mode === 'release'
                                            ? p.status === 'holding'
                                                ? 'Paid online. FarmLinked holds the money until the buyer confirms receipt (or a dispute is decided).'
                                                : 'Paid online. The seller was paid and you kept the commission. Waiting for the buyer to confirm receipt.'
                                            : 'Cash order. The seller keeps the sale and owes you the commission.'}
                                    </p>
                                    {p.mode === 'release' && (
                                        <p className="text-xs font-semibold">
                                            {p.payout_account ? `Send to: ${p.payout_account.method} · ${p.payout_account.name} · ${p.payout_account.number}` : 'The seller has not added a payout account yet.'}
                                        </p>
                                    )}
                                </div>
                                {p.mode === 'collect' && (
                                    <button onClick={() => collect(p)} className="rounded-full border-2 border-[#0D3B2E] px-4 py-2 text-sm font-bold text-[#0D3B2E] dark:border-[#22C55E] dark:text-[#22C55E]">
                                        Commission collected
                                    </button>
                                )}
                            </div>
                        ))
                    )}
                </section>

                <section className="space-y-3">
                    <h2 className="font-semibold">Completed</h2>
                    {history.length === 0 ? (
                        <p className="rounded-2xl border bg-white p-6 text-center text-sm text-muted-foreground">No completed transactions yet.</p>
                    ) : (
                        <ul className="divide-y rounded-2xl border bg-white">
                            {history.map((p) => (
                                <li key={p.id} className="flex flex-wrap justify-between gap-2 p-4 text-sm">
                                    <span>
                                        {p.order} · {p.seller ?? 'Seller'} · {p.status === 'released' ? `seller paid ${peso(p.net)}, you earned ${peso(p.commission)}` : `commission ${peso(p.commission)} collected`}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {p.reference ? `${p.reference} · ` : ''}
                                        {p.when}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="space-y-3">
                    <h2 className="font-semibold">Transaction log</h2>
                    {log.length === 0 ? (
                        <p className="rounded-2xl border bg-white p-6 text-center text-sm text-muted-foreground">No activity yet.</p>
                    ) : (
                        <ul id="transaction-log" className="divide-y rounded-2xl border bg-white text-sm">
                            {log.slice(0, shown).map((l) => (
                                <li key={l.id} className="flex flex-wrap items-start justify-between gap-2 p-3">
                                    <span>
                                        <span className="font-mono text-xs">{l.order}</span> · <span className="font-semibold">{events[l.event] ?? l.event}</span>
                                        {l.amount !== null && <> · {peso(l.amount)}</>}
                                        {l.note && <span className="block text-xs text-muted-foreground">{l.note}</span>}
                                        {l.refund_to !== null && (
                                            <span className="block text-xs font-semibold">
                                                {l.refund_to ? `Refund to: ${l.refund_to.method} · ${l.refund_to.name} · ${l.refund_to.number}` : 'The buyer has not added a refund account yet.'}
                                            </span>
                                        )}
                                    </span>
                                    <span className="text-xs text-muted-foreground">{l.when}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                    {log.length > FIRST && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-muted-foreground" role="status">
                                Showing {Math.min(shown, log.length)} of the latest {log.length}
                            </p>
                            <div className="flex gap-2">
                                {shown > FIRST && (
                                    <button type="button" onClick={() => setShown(FIRST)} aria-controls="transaction-log" className="h-11 rounded-full border bg-white px-5 text-sm font-semibold hover:bg-[#F3FCF4]">
                                        Show less
                                    </button>
                                )}
                                {shown < log.length && (
                                    <button type="button" onClick={() => setShown(shown + 10)} aria-controls="transaction-log" className="h-11 rounded-full bg-[#0D3B2E] px-5 text-sm font-semibold text-white hover:bg-[#0a2f25]">
                                        See more
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </section>

                <FeeRates rates={feeRates} />
            </Page>
        </>
    );
}
