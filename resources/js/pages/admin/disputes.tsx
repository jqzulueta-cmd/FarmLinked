import { confirmAsk, notify } from '@/lib/ask';
import { Page } from '@/components/admin-ui';
import { PhotoView } from '@/components/photo-view';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';


type Row = {
    id: number;
    order: string;
    buyer: string | null;
    seller: string | null;
    amount: number;
    reason: string;
    details: string;
    status: 'open' | 'escalated' | 'refunded' | 'rejected';
    seller_response: string | null;
    resolution_note: string | null;
    resolved_by: string | null;
    when: string;
    photo: string | null;
    delivery_photo: string | null;
    refund_to: { method: string; name: string; number: string } | null;
};

const peso = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const tone: Record<string, string> = { open: 'bg-amber-100 text-amber-800', escalated: 'bg-sky-100 text-sky-800', refunded: 'bg-green-100 text-green-800', rejected: 'bg-red-100 text-red-800' };
const label: Record<string, string> = { open: 'Waiting for seller', escalated: 'Seller disagrees: needs your decision', refunded: 'Refunded', rejected: 'Closed, no refund' };

function Decide({ id, amount }: { id: number; amount: number }) {
    const [note, setNote] = useState('');
    const go = async (outcome: 'refund' | 'reject') => {
        if (note.trim().length < 3) return void notify('Add a short note so both sides see why.');
        if (await confirmAsk(outcome === 'refund' ? { title: `Refund the buyer ${peso(amount)}?`, message: "The seller's payment and your commission are reversed.", action: 'Refund buyer' } : { title: 'Close this report with no refund?', action: 'Close report', danger: true })) {
            router.post(`/admin/disputes/${id}/resolve`, { outcome, note }, { preserveScroll: true });
        }
    };

    return (
        <div className="space-y-2 pt-2">
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={1000} placeholder="Decision note (shown to buyer and seller)" className="w-full rounded-lg border bg-white p-2 text-sm text-black" />
            <div className="flex gap-2">
                <button onClick={() => go('refund')} className="rounded-full bg-[#0D3B2E] px-4 py-2 text-sm font-bold text-[#22C55E]">
                    Refund buyer {peso(amount)}
                </button>
                <button onClick={() => go('reject')} className="rounded-full border-2 border-black/20 px-4 py-2 text-sm font-semibold text-black">
                    No refund
                </button>
            </div>
        </div>
    );
}

export default function Disputes({ disputes }: { disputes: Row[] }) {

    const active = disputes.filter((d) => d.status === 'open' || d.status === 'escalated');
    const closed = disputes.filter((d) => d.status === 'refunded' || d.status === 'rejected');

    const urgent = (d: Row) => d.status === 'escalated' && !d.seller_response;
    const card = (d: Row) => (
        <div key={d.id} className="space-y-1.5 rounded-2xl border bg-white p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                    #{d.id} · {d.order} · {d.buyer ?? 'Buyer'} → {d.seller ?? 'Seller'} · {peso(d.amount)}
                </p>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${urgent(d) ? 'bg-red-600 text-white' : tone[d.status]}`}>{urgent(d) ? 'Urgent: seller did not reply' : label[d.status]}</span>
            </div>
            <p>
                <span className="font-semibold">{d.reason}.</span> <span className="text-muted-foreground">“{d.details}”</span>
            </p>
            <PhotoView src={d.photo} label="View the buyer's photo" />
            <PhotoView src={d.delivery_photo} label="View proof of delivery" />
            {d.seller_response && <p className="text-muted-foreground">Seller: “{d.seller_response}”</p>}
            {d.resolution_note && (
                <p className="text-muted-foreground">
                    {d.resolved_by === 'admin' ? 'Your decision' : 'Seller'}: “{d.resolution_note}”
                </p>
            )}
            {d.status !== 'rejected' && (
                <p className="text-xs font-semibold">
                    {d.refund_to ? `Refund to: ${d.refund_to.method} · ${d.refund_to.name} · ${d.refund_to.number}` : 'The buyer has not added a refund account yet.'}
                </p>
            )}
            <p className="text-xs text-muted-foreground">{d.when}</p>
            {(d.status === 'open' || d.status === 'escalated') && <Decide id={d.id} amount={d.amount} />}
        </div>
    );

    return (
        <>
            <Head title="Disputes" />
            <Page title="Disputes and refunds" subtitle={`Buyers report problems. Sellers have 48 hours to agree or disagree; if they disagree or do not reply, you decide. You can also step in on an open report.`}>

                <section className="space-y-3">
                    <h2 className="font-semibold">Needs attention ({active.length})</h2>
                    {active.length === 0 ? <p className="rounded-2xl border bg-white p-6 text-center text-sm text-muted-foreground">No open disputes.</p> : active.map(card)}
                </section>

                <section className="space-y-3">
                    <h2 className="font-semibold">Closed</h2>
                    {closed.length === 0 ? <p className="rounded-2xl border bg-white p-6 text-center text-sm text-muted-foreground">Nothing closed yet.</p> : closed.map(card)}
                </section>
            </Page>
        </>
    );
}
