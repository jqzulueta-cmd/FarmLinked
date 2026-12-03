import { fits } from '@/lib/limits';
import { useForm } from '@inertiajs/react';
import { useState, type KeyboardEvent } from 'react';

type Rules = { min_kg: number; max_km: number };

const field = 'mt-1 h-11 w-full rounded-xl border bg-white px-3 text-sm font-normal text-neutral-900 outline-none focus:border-[#0D3B2E] dark:bg-neutral-900 dark:text-white';

/** The seller's delivery rules, changed in place. Not a <form>: it sits inside the product form, whose typed values must stay. */
export default function DeliveryRulesLine({ rules, className = '' }: { rules: Rules; className?: string }) {
    const limits = useForm({ min_kg: '', max_km: '' });
    const [editing, setEditing] = useState(false);

    const open = () => {
        limits.setData({ min_kg: String(rules.min_kg), max_km: String(rules.max_km) });
        limits.clearErrors();
        setEditing(true);
    };
    const save = () => limits.post('/farmer/delivery', { preserveScroll: true, preserveState: true, onSuccess: () => setEditing(false) });
    // Enter saves the rules instead of posting the product
    const onKeyDown = (e: KeyboardEvent) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        save();
    };

    return (
        <div className={`rounded-xl bg-[#F3FCF4] px-4 py-3 text-sm dark:bg-neutral-800 ${className}`}>
            {!editing ? (
                <p className="text-muted-foreground">
                    Delivery: {rules.min_kg} kg for every {rules.max_km} km ·{' '}
                    <button type="button" onClick={open} className="font-semibold text-[#0D3B2E] underline dark:text-[#22C55E]">
                        Change
                    </button>
                    {limits.recentlySuccessful && <span className="ml-2 text-green-700">Saved.</span>}
                </p>
            ) : (
                <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3 font-medium">
                        <label className="block">
                            Minimum order (kg)
                            <input type="number" step="any" autoFocus value={limits.data.min_kg} onKeyDown={onKeyDown} onChange={(e) => fits(e.target.value, 10000) && limits.setData('min_kg', e.target.value)} className={field} />
                        </label>
                        <label className="block">
                            Per distance (km)
                            <input type="number" step="any" value={limits.data.max_km} onKeyDown={onKeyDown} onChange={(e) => fits(e.target.value, 2000) && limits.setData('max_km', e.target.value)} className={field} />
                        </label>
                    </div>
                    {(limits.errors.min_kg || limits.errors.max_km) && <p className="text-red-600">{limits.errors.min_kg ?? limits.errors.max_km}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={save} disabled={limits.processing} className="h-10 rounded-full bg-[#0D3B2E] px-5 font-bold text-[#22C55E] hover:bg-[#0a2f25] disabled:opacity-50">
                            Save rules
                        </button>
                        <button type="button" onClick={() => setEditing(false)} className="h-10 rounded-full border px-5 font-semibold">
                            Cancel
                        </button>
                        <span className="text-xs text-muted-foreground">Farther buyers need more kilos. Applies to all your products, new orders only.</span>
                    </div>
                </div>
            )}
        </div>
    );
}
