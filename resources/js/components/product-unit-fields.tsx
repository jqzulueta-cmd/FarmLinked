import { unitLabel } from '@/lib/units';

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
};

// kg and liter count as 1 kg per unit automatically
const autoWeight = (u: string) => (u === 'kg' || u === 'liter' ? 1 : '');

export default function ProductUnitFields({ categories, value, onChange, errors = {} }: Props) {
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
        <div className="space-y-4">
            <div>
                <label className="text-sm font-semibold">Category</label>
                <select
                    value={value.category}
                    onChange={(e) => pickCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:border-[#0D3B2E]"
                >
                    <option value="">Select a category</option>
                    {Object.keys(categories).map((c) => (
                        <option key={c} value={c}>
                            {c}
                        </option>
                    ))}
                </select>
                {errors.category && <p className="text-xs text-red-600">{errors.category}</p>}
            </div>

            {units.length > 0 && (
                <div className="space-y-3 rounded-xl border p-4">
                    <p className="text-sm font-semibold">Units you sell in</p>
                    <p className="text-xs text-muted-foreground">
                        Tick every unit buyers can choose. Pick one as the main unit. Your price and stock are counted in the main unit.
                    </p>

                    {units.map((u) => {
                        const on = u in value.unit_options;
                        const isBase = u === base;
                        return (
                            <div key={u} className="flex flex-wrap items-center gap-3">
                                <label className="flex w-28 items-center gap-2 text-sm capitalize">
                                    <input type="checkbox" checked={on} disabled={isBase} onChange={() => toggle(u)} />
                                    {unitLabel(u)}
                                </label>

                                <label className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <input type="radio" name="base-unit" checked={isBase} onChange={() => pickBase(u)} />
                                    main unit
                                </label>

                                {on && !isBase && (
                                    <span className="flex items-center gap-2 text-sm">
                                        1 {unitLabel(u)} =
                                        <input
                                            type="number"
                                            min={0}
                                            step="any"
                                            value={value.unit_options[u]}
                                            onChange={(e) => setFactor(u, e.target.value)}
                                            className={small}
                                        />
                                        {unitLabel(base)}
                                    </span>
                                )}
                                {errors[`unit_options.${u}`] && <p className="text-xs text-red-600">{errors[`unit_options.${u}`]}</p>}
                            </div>
                        );
                    })}

                    {base && base !== 'kg' && base !== 'liter' && (
                        <div className="flex flex-wrap items-center gap-2 border-t pt-3 text-sm">
                            1 {unitLabel(base)} weighs
                            <input
                                type="number"
                                min={0}
                                step="any"
                                value={value.kg_per_base}
                                onChange={(e) => onChange({ ...value, kg_per_base: e.target.value === '' ? '' : Number(e.target.value) })}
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