import { router, useForm } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

export type DisputeInfo = {
    id: number;
    status: 'open' | 'escalated' | 'refunded' | 'rejected';
    reason: string;
    details: string;
    seller_response: string | null;
    resolution_note: string | null;
    resolved_by: string | null;
};

const tone: Record<string, string> = {
    open: 'bg-amber-100 text-amber-800',
    escalated: 'bg-sky-100 text-sky-800',
    refunded: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
};
const label: Record<string, string> = { open: 'Waiting for the seller', escalated: 'With FarmLinked admin', refunded: 'Refunded', rejected: 'Report closed, no refund' };

/** What happened to a report, shown to buyer and seller. */
export function DisputeBox({ d, children }: { d: DisputeInfo; children?: React.ReactNode }) {
    return (
        <div className="space-y-1.5 rounded-xl border p-3 text-sm print:hidden">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" /> Report #{d.id}: {d.reason}
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${tone[d.status]}`}>{label[d.status]}</span>
            </p>
            <p className="text-muted-foreground">“{d.details}”</p>
            {d.seller_response && <p className="text-muted-foreground">Seller said: “{d.seller_response}”</p>}
            {d.resolution_note && (
                <p className="text-muted-foreground">
                    {d.resolved_by === 'admin' ? 'Admin' : 'Seller'}: “{d.resolution_note}”
                </p>
            )}
            {children}
        </div>
    );
}

/** Buyer: report a problem with one seller's part of the order. */
export function ReportProblem({ orderId, sellerId, reasons }: { orderId: number; sellerId: number; reasons: Record<string, string> }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ seller_id: sellerId, reason: Object.keys(reasons)[0], details: '' });
    const errors = form.errors as Record<string, string | undefined>;

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/orders/${orderId}/dispute`, { preserveScroll: true, onSuccess: () => setOpen(false) });
    };

    if (!open) {
        return (
            <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold print:hidden">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> Report a problem / ask for a refund
            </button>
        );
    }

    return (
        <form onSubmit={submit} className="space-y-2 rounded-xl border p-3 text-sm print:hidden">
            <p className="font-semibold">What went wrong?</p>
            <select value={form.data.reason} onChange={(e) => form.setData('reason', e.target.value)} className="h-10 w-full rounded-lg border bg-white px-2 dark:bg-neutral-800">
                {Object.entries(reasons).map(([k, v]) => (
                    <option key={k} value={k}>
                        {v}
                    </option>
                ))}
            </select>
            <textarea
                value={form.data.details}
                onChange={(e) => form.setData('details', e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Tell us what happened (at least 10 characters)"
                className="w-full rounded-lg border bg-white p-2 dark:bg-neutral-800"
            />
            {(errors.details || errors.reason) && <p className="text-xs text-red-600">{errors.details ?? errors.reason}</p>}
            <div className="flex gap-2">
                <button type="submit" disabled={form.processing} className="h-10 rounded-full bg-[#0D3B2E] px-5 text-xs font-bold text-[#D4F34A] disabled:opacity-60">
                    Send report
                </button>
                <button type="button" onClick={() => setOpen(false)} className="h-10 rounded-full border px-5 text-xs font-semibold">
                    Cancel
                </button>
            </div>
            <p className="text-xs text-muted-foreground">The seller can agree to refund you. If they disagree, FarmLinked decides.</p>
        </form>
    );
}

/** Seller: agree to refund, or contest (sends it to the admin). */
export function SellerResponse({ id }: { id: number }) {
    const [note, setNote] = useState('');
    const send = (action: 'refund' | 'contest') => {
        if (action === 'contest' && note.trim().length < 5) return alert('Please explain why you disagree.');
        if (action === 'refund' && !confirm('Refund the buyer? The sale will be reversed.')) return;
        router.post(`/disputes/${id}/respond`, { action, note }, { preserveScroll: true });
    };

    return (
        <div className="space-y-2 pt-1">
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={1000} placeholder="Your side (needed if you disagree)" className="w-full rounded-lg border bg-white p-2 text-sm dark:bg-neutral-800" />
            <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => send('refund')} className="h-10 rounded-full bg-[#0D3B2E] px-5 text-xs font-bold text-[#D4F34A]">
                    Agree to refund
                </button>
                <button type="button" onClick={() => send('contest')} className="h-10 rounded-full border px-5 text-xs font-semibold">
                    I disagree, send to admin
                </button>
            </div>
        </div>
    );
}
