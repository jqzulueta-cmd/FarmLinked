import Star from '@/components/required-star';
import { fits } from '@/lib/limits';
import { unitLabel } from '@/lib/units';
import type { ReactNode } from 'react';

export type UnitValue = {
    category: string;
    unit: string; // main unit (the one the price and stock are counted in)
    kg_per_base: number | '';
    unit_options: Record<string, number | ''>;
};

type Props = {
    categories: Record<string, string[]>;
    value: UnitValue;
    onChange: (v: UnitValue) => void;
    errors?: Record<string, string | undefined>;
    children?: ReactNode; // shown between the category and the units box
};

// kg and liter count as 1 kg per unit automatically
const autoWeight = (u: string) => (u === 'kg' || u === 'liter' ? 1 : '');

// rough size order, so the conversion is always asked as "1 big unit = N small units" (never "1 piece = 0.033 tray")
const RANK: Record<string, number> = { piece: 1, sachet: 1, bundle: 2, pack: 2, kg: 3, liter: 3, bag: 4, tray: 4, box: 4, sack: 5 };
const smaller = (a: string, b: string) => (RANK[a] ?? 3) < (RANK[b] ?? 3);
const round = (n: number) => Math.round(n * 1000) / 1000;

export default function ProductUnitFields({ categories, value, onChange, errors = {}, children }: Props) {
    const units = categories[value.category] ?? [];
    const base = value.unit;

    const pickCategory = (category: string) => {
        const first = categories[category]?.[0] ?? '';
        onChange({
            category,
            unit: first,
            kg_per_base: autoWeight(first),
            unit_options: first ? { [first]: 1 } : {},
        });
    };

    const pickBase = (u: string) => onChange({ ...value, unit: u, kg_per_base: autoWeight(u), unit_options: { [u]: 1 } });

    const toggle = (u: string) => {
        const next = { ...value.unit_options };
        if (u in next) delete next[u];
        else next[u] = '';
        onChange({ ...value, unit_options: next });
    };

    const setFactor = (u: string, n: string) => onChange({ ...value, unit_options: { ...value.unit_options, [u]: n === '' ? '' : Number(n) } });

    const small = 'w-24 rounded-full border px-3 py-1 text-sm outline-none focus:border-[#0D3B2E]';

    return (
        // "contents": the parts line up in the parent's two-column grid
        <div className="contents">
            <label className="flex flex-col gap-1 text-sm font-semibold">
                <span>
                    Category
                    <Star />
                </span>
                <select
                    required
                    value={value.category}
                    onChange={(e) => pickCategory(e.target.value)}
                    className="h-11 w-full rounded-xl border bg-[#F3FCF4] px-3 text-sm font-normal outline-none focus:border-[#0D3B2E] dark:bg-neutral-800"
                >
                    <option value="">Select a category</option>
                    {Object.keys(categories).map((c) => (
                        <option key={c} value={c}>
                            {c}
                        </option>
                    ))}
                </select>
                {errors.category && <span className="text-xs font-normal text-red-600">{errors.category}</span>}
            </label>

            {children}

            {units.length > 0 && (
                <div className="space-y-3 rounded-xl border p-4 sm:col-span-2">
                    <p className="text-sm font-semibold">
                        Units you sell in
                        <Star />
                    </p>
                    <ol className="list-decimal space-y-0.5 pl-4 text-xs text-muted-foreground">
                        <li>
                            Pick your <b>main unit</b>: your price and stock are counted in it{base ? ` (now: per ${unitLabel(base)})` : ''}. It is always for sale.
                        </li>
                        <li>
                            Tick any <b>extra unit</b> buyers can also choose, and say how it converts.
                        </li>
                    </ol>

                    <div className="hidden grid-cols-[9rem_10rem] gap-3 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase sm:grid">
                        <span>Main unit</span>
                        <span>Buyers can also buy by</span>
                    </div>

                    {units.map((u) => {
                        const on = u in value.unit_options;
                        const isBase = u === base;
                        return (
                            <div key={u} className="flex flex-wrap items-center gap-3">
                                <label className="flex w-36 items-center gap-2 text-sm capitalize">
                                    <input type="radio" name="base-unit" checked={isBase} onChange={() => pickBase(u)} />
                                    {unitLabel(u)}
                                </label>

                                <label className={`flex w-40 items-center gap-2 text-sm ${isBase ? 'text-muted-foreground' : ''}`}>
                                    <input type="checkbox" checked={on} disabled={isBase} onChange={() => toggle(u)} />
                                    {isBase ? 'Always sold (main)' : `Also sell by ${unitLabel(u)}`}
                                </label>

                                {on && !isBase && !smaller(u, base) && (
                                    <span className="flex items-center gap-2 text-sm">
                                        1 {unitLabel(u)} =
                                        <input
                                            type="number"
                                            min={0}
                                            step="any"
                                            value={value.unit_options[u]}
                                            max={10000}
                                            onChange={(e) => fits(e.target.value, 10000, 3) && setFactor(u, e.target.value)}
                                            className={small}
                                            aria-label={`How many ${unitLabel(base)} in 1 ${unitLabel(u)}`}
                                        />
                                        {unitLabel(base)}
                                    </span>
                                )}
                                {on && !isBase && smaller(u, base) && (
                                    // the server stores "main units per unit", so 30 pieces per tray is saved as 1/30
                                    <span className="flex items-center gap-2 text-sm">
                                        1 {unitLabel(base)} =
                                        <input
                                            type="number"
                                            min={1}
                                            step="any"
                                            value={value.unit_options[u] ? round(1 / Number(value.unit_options[u])) : ''}
                                            max={10000}
                                            onChange={(e) => fits(e.target.value, 10000, 3) && setFactor(u, e.target.value === '' || Number(e.target.value) <= 0 ? '' : String(1 / Number(e.target.value)))}
                                            className={small}
                                            aria-label={`How many ${unitLabel(u)} in 1 ${unitLabel(base)}`}
                                        />
                                        {unitLabel(u)}
                                    </span>
                                )}
                                {errors[`unit_options.${u}`] && <p className="text-xs text-red-600">{errors[`unit_options.${u}`]}</p>}
                            </div>
                        );
                    })}

                    {Object.keys(value.unit_options).some((u) => smaller(u, base)) && (
                        <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
                            Tip: make the smallest unit the main unit (e.g. Piece for eggs). Stock is counted in the main unit, so selling single pieces out of
                            trays leaves rounded leftovers.
                        </p>
                    )}

                    {base && base !== 'kg' && base !== 'liter' && (
                        <div className="flex flex-wrap items-center gap-2 border-t pt-3 text-sm">
                            <span>
                                1 {unitLabel(base)} weighs
                                <Star />
                            </span>
                            <input
                                type="number"
                                min={0}
                                step="any"
                                value={value.kg_per_base}
                                max={1000}
                                onChange={(e) => fits(e.target.value, 1000, 3) && onChange({ ...value, kg_per_base: e.target.value === '' ? '' : Number(e.target.value) })}
                                className={small}
                            />
                            kg
                            <span className="text-xs text-muted-foreground">(used for the delivery requirement)</span>
                        </div>
                    )}
                    {errors.unit && <p className="text-xs text-red-600">{errors.unit}</p>}
                    {errors.kg_per_base && <p className="text-xs text-red-600">{errors.kg_per_base}</p>}
                </div>
            )}
        </div>
    );
}