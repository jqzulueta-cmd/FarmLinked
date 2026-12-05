import { useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

export type PayoutInfo = { method: string; name: string; number: string } | null;

/**
 * Where FarmLinked sends a user's money: a seller's sales, or a buyer's refunds. Shows the saved account
 * (masked) with a Change button, or the form. `required` (sellers) opens the form and nags until it is set.
 */
export default function PayoutAccount({ payout, title, purpose, required = false }: { payout: PayoutInfo; title: string; purpose: string; required?: boolean }) {
    const [editing, setEditing] = useState(!payout && required);
    const form = useForm({ payout_method: 'gcash', payout_name: '', payout_bank: '', payout_number: '' });
    const save = (e: FormEvent) => {
        e.preventDefault();
        form.put('/settings/payout-account', { preserveScroll: true, onSuccess: () => { setEditing(false); form.reset(); } });
    };
    const gcash = form.data.payout_method === 'gcash';

    if (!editing) {
        return (
            <div className="flex flex-wrap items-center justify-between gap-3 fl-panel p-4 text-sm dark:bg-card">
                <div>
                    <p className="text-xs text-muted-foreground">{title}</p>
                    <p className="font-semibold">{payout ? `${payout.method} · ${payout.name} · ${payout.number}` : 'Not added yet'}</p>
                    {!payout && <p className="text-xs text-muted-foreground">{purpose}</p>}
                </div>
                <button type="button" onClick={() => setEditing(true)} className="h-10 rounded-full border px-4 text-xs font-semibold">
                    {payout ? 'Change' : 'Add'}
                </button>
            </div>
        );
    }

    return (
        <form onSubmit={save} className={`space-y-3 fl-panel p-4 text-sm dark:bg-card ${payout || !required ? '' : 'border-amber-300'}`}>
            <div>
                <h2 className="font-semibold">{title}</h2>
                <p className="text-xs text-muted-foreground">{purpose} Only you and the FarmLinked admin can see it.</p>
                {!payout && required && <p className="mt-1 text-xs font-semibold text-amber-700">Add this so you can get paid.</p>}
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Account type">
                {[
                    ['gcash', 'GCash'],
                    ['bank', 'Bank account'],
                ].map(([value, label]) => (
                    <button key={value} type="button" aria-pressed={form.data.payout_method === value} onClick={() => form.setData('payout_method', value)} className="fl-chip">
                        {label}
                    </button>
                ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                {!gcash && (
                    <label className="block text-xs font-semibold">
                        Bank name
                        <input value={form.data.payout_bank} onChange={(e) => form.setData('payout_bank', e.target.value)} maxLength={60} placeholder="e.g. BDO, BPI, Landbank" className="fl-input mt-1 font-normal" />
                    </label>
                )}
                <label className="block text-xs font-semibold">
                    Account name
                    <input value={form.data.payout_name} onChange={(e) => form.setData('payout_name', e.target.value)} maxLength={100} placeholder="Name on the account" autoComplete="name" className="fl-input mt-1 font-normal" />
                </label>
                <label className="block text-xs font-semibold">
                    {gcash ? 'GCash number' : 'Account number'}
                    <input value={form.data.payout_number} onChange={(e) => form.setData('payout_number', e.target.value)} inputMode="numeric" maxLength={30} placeholder={gcash ? '09171234567' : 'Account number'} autoComplete="off" className="fl-input mt-1 font-normal" />
                </label>
            </div>
            {(form.errors.payout_number || form.errors.payout_name || form.errors.payout_bank || form.errors.payout_method) && (
                <p role="alert" className="text-xs text-red-600">
                    {form.errors.payout_number ?? form.errors.payout_name ?? form.errors.payout_bank ?? form.errors.payout_method}
                </p>
            )}
            <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={form.processing} className="h-10 rounded-full bg-[#0D3B2E] px-5 text-xs font-bold text-[#22C55E] disabled:opacity-60">
                    Save
                </button>
                {(payout || !required) && (
                    <button type="button" onClick={() => { setEditing(false); form.reset(); form.clearErrors(); }} className="h-10 rounded-full border px-5 text-xs font-semibold">
                        Cancel
                    </button>
                )}
            </div>
        </form>
    );
}
