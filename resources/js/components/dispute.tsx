import { confirmAsk, notify } from '@/lib/ask';
import { PhotoView } from '@/components/photo-view';
import { router, useForm } from '@inertiajs/react';
import { AlertTriangle, ImagePlus, X } from 'lucide-react';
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
    reply_by?: string; // seller side only
    photo?: string | null;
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
            <PhotoView src={d.photo} label="View the buyer's photo" />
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
    const form = useForm({ seller_id: sellerId, reason: Object.keys(reasons)[0], details: '', photo: null as File | null });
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
            <div className="space-y-1.5">
                <p className="text-xs font-semibold">
                    Photo <span className="font-normal text-muted-foreground">(optional, up to 4 MB)</span>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-xs font-bold focus-within:ring-2 focus-within:ring-[#22C55E]">
                        <ImagePlus className="h-4 w-4" aria-hidden="true" /> {form.data.photo ? 'Change photo' : 'Upload photo'}
                        <input type="file" accept="image/*" className="sr-only" onChange={(e) => { form.setData('photo', e.target.files?.[0] ?? null); e.target.value = ''; }} />
                    </label>
                    {form.data.photo && (
                        <span className="fl-chip !h-8 max-w-full min-w-0">
                            <span className="truncate">{form.data.photo.name}</span>
                            <button type="button" onClick={() => form.setData('photo', null)} aria-label="Remove photo">
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                        </span>
                    )}
                </div>
            </div>
            {(errors.details || errors.reason || errors.photo) && <p className="text-xs text-red-600">{errors.details ?? errors.reason ?? errors.photo}</p>}
            <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={form.processing} className="h-10 rounded-full bg-[#0D3B2E] px-5 text-xs font-bold text-[#22C55E] disabled:opacity-60">
                    Send report
                </button>
                <button type="button" onClick={() => setOpen(false)} className="h-10 rounded-full border px-5 text-xs font-semibold">
                    Cancel
                </button>
            </div>
            <p className="text-xs text-muted-foreground">The seller has 48 hours to reply. If they disagree or do not reply, FarmLinked decides.</p>
        </form>
    );
}

/** Seller: agree to refund, or contest (sends it to the admin). */
export function SellerResponse({ id, replyBy }: { id: number; replyBy?: string }) {
    const [note, setNote] = useState('');
    const send = async (action: 'refund' | 'contest') => {
        if (action === 'contest' && note.trim().length < 5) return void notify('Please explain why you disagree.');
        if (action === 'refund' && !(await confirmAsk({ title: 'Refund the buyer?', message: 'The sale will be reversed.', action: 'Refund buyer' }))) return;
        router.post(`/disputes/${id}/respond`, { action, note }, { preserveScroll: true });
    };

    return (
        <div className="space-y-2 pt-1">
            {replyBy && (
                <p className="text-xs font-semibold text-amber-700">
                    Reply by {new Date(replyBy).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}, or it goes to FarmLinked admin as urgent.
                </p>
            )}
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={1000} placeholder="Your side (needed if you disagree)" className="w-full rounded-lg border bg-white p-2 text-sm dark:bg-neutral-800" />
            <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => send('refund')} className="h-10 rounded-full bg-[#0D3B2E] px-5 text-xs font-bold text-[#22C55E]">
                    Agree to refund
                </button>
                <button type="button" onClick={() => send('contest')} className="h-10 rounded-full border px-5 text-xs font-semibold">
                    I disagree, send to admin
                </button>
            </div>
        </div>
    );
}

/** Buyer: ask the seller to cancel their part (after they accepted, before shipping). */
export function CancelRequest({ orderId, sellerId, canRequest, state }: { orderId: number; sellerId: number; canRequest: boolean; state: 'pending' | 'declined' | null }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ seller_id: sellerId, reason: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/orders/${orderId}/cancel-request`, { preserveScroll: true, onSuccess: () => setOpen(false) });
    };

    if (state === 'pending') return <p className="text-xs font-semibold text-amber-700 print:hidden">Cancellation requested. Waiting for the seller to answer.</p>;
    if (state === 'declined') return <p className="text-xs font-semibold text-muted-foreground print:hidden">The seller declined your cancellation request.</p>;
    if (!canRequest) return null;

    if (!open) {
        return (
            <button type="button" onClick={() => setOpen(true)} className="rounded-full border-2 border-red-300 px-4 py-1.5 text-xs font-bold text-red-700 print:hidden">
                Request cancellation
            </button>
        );
    }

    return (
        <form onSubmit={submit} className="space-y-2 rounded-xl border p-3 text-sm print:hidden">
            <p className="font-semibold">Why do you want to cancel?</p>
            <textarea value={form.data.reason} onChange={(e) => form.setData('reason', e.target.value)} rows={2} maxLength={500} placeholder="Your reason (at least 5 characters)" className="w-full rounded-lg border bg-white p-2 dark:bg-neutral-800" />
            {form.errors.reason && <p className="text-xs text-red-600">{form.errors.reason}</p>}
            <div className="flex gap-2">
                <button type="submit" disabled={form.processing} className="h-10 rounded-full bg-[#0D3B2E] px-5 text-xs font-bold text-[#22C55E] disabled:opacity-60">
                    Send request
                </button>
                <button type="button" onClick={() => setOpen(false)} className="h-10 rounded-full border px-5 text-xs font-semibold">
                    Back
                </button>
            </div>
            <p className="text-xs text-muted-foreground">The seller decides. If they approve, anything you paid for this part is refunded.</p>
        </form>
    );
}
