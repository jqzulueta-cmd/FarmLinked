import { useForm } from '@inertiajs/react';
import { Flag } from 'lucide-react';
import { useState } from 'react';

const REASONS: Record<string, string> = {
    scam: 'Scam or fraud',
    fake: 'Fake or misleading listing',
    prohibited: 'Prohibited item',
    abuse: 'Rude or abusive behavior',
    other: 'Something else',
};

/** One button to report a listing or its seller to the FarmLinked admin. */
export default function ReportButton({ productId, sellerId }: { productId: number; sellerId: number }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ product_id: productId as number | null, user_id: sellerId, reason: 'fake', details: '' });

    if (form.recentlySuccessful) return <p className="text-xs text-muted-foreground">Thanks. FarmLinked will review your report.</p>;

    return open ? (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                form.post('/reports', { preserveScroll: true, onSuccess: () => setOpen(false) });
            }}
            className="w-full space-y-2 rounded-xl border p-3 text-sm"
        >
            <fieldset className="flex flex-wrap gap-4">
                <legend className="mb-1 font-semibold">What do you want to report?</legend>
                {[
                    { id: productId as number | null, text: 'This listing' },
                    { id: null, text: 'This seller' },
                ].map((t) => (
                    <label key={t.text} className="flex items-center gap-1.5">
                        <input type="radio" name="report-target" checked={form.data.product_id === t.id} onChange={() => form.setData('product_id', t.id)} />
                        {t.text}
                    </label>
                ))}
            </fieldset>
            <select aria-label="Reason" value={form.data.reason} onChange={(e) => form.setData('reason', e.target.value)} className="h-10 w-full rounded-lg border bg-white px-2 dark:bg-neutral-800">
                {Object.entries(REASONS).map(([k, v]) => (
                    <option key={k} value={k}>
                        {v}
                    </option>
                ))}
            </select>
            <textarea
                value={form.data.details}
                onChange={(e) => form.setData('details', e.target.value)}
                maxLength={1000}
                rows={2}
                placeholder="What happened? (optional)"
                aria-label="Details"
                className="w-full rounded-lg border bg-white p-2 dark:bg-neutral-800"
            />
            {Object.values(form.errors)[0] && <p className="text-red-600">{Object.values(form.errors)[0]}</p>}
            <div className="flex gap-3">
                <button type="submit" disabled={form.processing} className="rounded-full bg-red-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
                    Send report
                </button>
                <button type="button" onClick={() => setOpen(false)} className="text-xs font-semibold underline">
                    Cancel
                </button>
            </div>
        </form>
    ) : (
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-red-700">
            <Flag className="h-3.5 w-3.5" aria-hidden="true" /> Report
        </button>
    );
}
