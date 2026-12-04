import DeliveryRulesLine from '@/components/delivery-rules-line';
import PageHeader from '@/components/page-header';
import ProductUnitFields from '@/components/product-unit-fields';
import Star from '@/components/required-star';
import AppLayout from '@/layouts/app-layout';
import { fits } from '@/lib/limits';
import { unitLabel } from '@/lib/units';
import { Head, useForm } from '@inertiajs/react';
import { Camera, ImagePlus } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { useMemo, useRef } from 'react';

const breadcrumbs = [
    { title: 'My Products', href: '/farmer/products' },
    { title: 'Add Product', href: '/farmer/products/create' },
];

const input =
    'w-full rounded-xl border bg-[#F3FCF4] px-3 py-2.5 text-sm font-normal text-neutral-900 outline-none focus:border-[#0D3B2E] focus:ring-2 focus:ring-[#22C55E] dark:bg-neutral-800 dark:text-white';

function Field({
    label,
    required,
    error,
    className = '',
    children,
}: {
    label: string;
    required?: boolean;
    error?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <label className={`flex flex-col gap-1 text-sm font-semibold ${className}`}>
            <span>
                {label}
                {required && <Star />}
            </span>
            {children}
            {error && <span className="text-xs font-normal text-red-600">{error}</span>}
        </label>
    );
}

type Editing = {
    id: number;
    name: string;
    description: string;
    category: string;
    size: string;
    unit: string;
    kg_per_base: number;
    unit_options: Record<string, number>;
    price: string;
    stock: string;
    low_stock: string;
    harvest_date: string;
    best_before: string;
    photo: string | null;
};

// one page for both: Add product, and Edit product when `product` is given
export default function ProductCreate({
    categories,
    eggSizes,
    deliveryRules,
    product,
}: {
    categories: Record<string, string[]>;
    eggSizes: Record<string, number>;
    deliveryRules: { min_kg: number; max_km: number };
    product?: Editing;
}) {
    const { data, setData, post, transform, processing, errors } = useForm({
        name: product?.name ?? '',
        description: product?.description ?? '',
        category: product?.category ?? '',
        size: product?.size ?? '',
        unit: product?.unit ?? '',
        kg_per_base: (product?.kg_per_base ?? '') as number | '',
        unit_options: (product?.unit_options ?? {}) as Record<string, number | ''>,
        price: product?.price ?? '',
        stock: product?.stock ?? '',
        low_stock: product?.low_stock ?? '',
        harvest_date: product?.harvest_date ?? '',
        best_before: product?.best_before ?? '',
        photo: null as File | null,
    });

    const fileRef = useRef<HTMLInputElement>(null);
    const preview = useMemo(() => (data.photo ? URL.createObjectURL(data.photo) : (product?.photo ?? null)), [data.photo, product?.photo]);
    const mainUnit = unitLabel(data.unit) || 'unit';
    const whole = !['kg', 'liter'].includes(data.unit); // pieces, trays, packs... are counted, never 2.5
    // dates start today; when editing, an older saved date is still accepted
    const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
    const floor = (saved?: string) => (saved && saved < today ? saved : today);
    const harvestMin = floor(product?.harvest_date);
    const bestMin = [floor(product?.best_before), data.harvest_date].sort()[1];

    // what is still empty; the server checks the same things again
    const missing = [
        !data.name.trim() && 'product name',
        !data.category && 'category',
        data.category === 'Eggs' && !data.size && 'egg size',
        Object.entries(data.unit_options).some(([u, n]) => u !== data.unit && !(Number(n) > 0)) && 'how your units convert',
        data.unit !== '' && !['kg', 'liter'].includes(data.unit) && !(Number(data.kg_per_base) > 0) && 'weight of 1 unit',
        !(Number(data.price) > 0) && 'price',
        String(data.stock) === '' && 'stock',
    ].filter(Boolean) as string[];

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (missing.length) return;
        if (!product) return post('/farmer/products', { forceFormData: true });
        transform((d) => ({ ...d, _method: 'put' })); // file uploads must be POST; Laravel reads _method as PUT
        post(`/farmer/products/${product.id}`, { forceFormData: true });
    };

    return (
        <AppLayout breadcrumbs={product ? [breadcrumbs[0], { title: 'Edit Product', href: `/farmer/products/${product.id}/edit` }] : breadcrumbs}>
            <Head title={product ? 'Edit Product' : 'Add Product'} />
            <form onSubmit={submit} className="flex w-full flex-col gap-5">
                <PageHeader
                    title={product ? 'Edit product' : 'Add product'}
                    subtitle={
                        product
                            ? 'Changes show to buyers right away. Orders already placed keep their old price.'
                            : 'This will be posted on the Home feed for buyers.'
                    }
                />

                <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[3fr_2fr]">
                    <div className="fl-panel grid items-start gap-4 p-4 sm:grid-cols-2 sm:p-6">
                        <Field label="Product name" required error={errors.name}>
                            <input
                                required
                                className={input}
                                placeholder="e.g. Fresh tomatoes"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                            />
                        </Field>

                        <ProductUnitFields
                            categories={categories}
                            value={{
                                category: data.category,
                                unit: data.unit,
                                kg_per_base: data.kg_per_base,
                                unit_options: data.unit_options,
                            }}
                            onChange={(v) => setData({ ...data, ...v })}
                            errors={errors as Record<string, string | undefined>}
                        >
                            <Field label="Description (optional)" error={errors.description} className="sm:col-span-2">
                                <textarea
                                    className={input}
                                    rows={3}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                />
                            </Field>
                        </ProductUnitFields>

                        {data.category === 'Eggs' && (
                            <fieldset className="flex flex-col gap-2 text-sm font-semibold sm:col-span-2">
                                <legend className="mb-1">
                                    Egg size
                                    <Star />
                                </legend>
                                <div className="flex flex-wrap gap-2">
                                    {Object.entries(eggSizes).map(([size, kg]) => (
                                        <label
                                            key={size}
                                            className={`cursor-pointer rounded-full border px-4 py-2 font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#22C55E] ${
                                                data.size === size ? 'border-[#0D3B2E] bg-[#22C55E] text-[#0D3B2E]' : 'bg-white dark:bg-neutral-800'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="size"
                                                value={size}
                                                checked={data.size === size}
                                                // weight follows the main unit: a tray holds 30 eggs
                                                onChange={() =>
                                                    setData({
                                                        ...data,
                                                        size,
                                                        kg_per_base: data.unit === 'tray' ? Math.round(kg * 30 * 1000) / 1000 : kg,
                                                    })
                                                }
                                                className="sr-only"
                                            />
                                            {size}
                                        </label>
                                    ))}
                                </div>
                                <span className="text-muted-foreground text-xs font-normal">
                                    Applies to pieces and trays. Picking a size fills in the weight per piece; change it if yours differ. Selling
                                    several sizes? Post one listing per size.
                                </span>
                                {errors.size && <span className="text-xs font-normal text-red-600">{errors.size}</span>}
                            </fieldset>
                        )}

                        <Field label={`Price per ${mainUnit} (₱)`} required error={errors.price}>
                            <input
                                required
                                className={input}
                                type="number"
                                min="0"
                                step="0.01"
                                value={data.price}
                                max="100000"
                                onChange={(e) => fits(e.target.value, 100000) && setData('price', e.target.value)}
                            />
                        </Field>
                        <Field label={`Stock available (${mainUnit})`} required error={errors.stock}>
                            <input
                                required
                                className={input}
                                type="number"
                                min="0"
                                step={whole ? 1 : 0.01}
                                value={data.stock}
                                max="100000"
                                onChange={(e) => fits(e.target.value, 100000, whole ? 0 : 2) && setData('stock', e.target.value)}
                            />
                        </Field>
                        <Field label={`Warn me when stock drops to (${mainUnit})`} error={errors.low_stock}>
                            <input
                                className={input}
                                type="number"
                                min="0"
                                step={whole ? 1 : 0.01}
                                value={data.low_stock}
                                max="100000"
                                placeholder={data.stock ? `${Math.round(Number(data.stock) * 10) / 100} (a tenth)` : 'a tenth of your stock'}
                                onChange={(e) => fits(e.target.value, 100000, whole ? 0 : 2) && setData('low_stock', e.target.value)}
                            />
                            <span className="text-muted-foreground text-xs font-normal">
                                You get a bell notice and a badge. Leave empty for a tenth of your stock.
                            </span>
                        </Field>

                        <Field label="Harvest date (optional)" error={errors.harvest_date}>
                            <input
                                className={input}
                                type="date"
                                min={harvestMin}
                                max="2099-12-31"
                                value={data.harvest_date}
                                onChange={(e) => setData('harvest_date', e.target.value)}
                            />
                            <span className="text-muted-foreground text-xs font-normal">Pick a future date to sell this as a pre-order.</span>
                        </Field>

                        <Field label="Best before date (optional)" error={errors.best_before}>
                            <input
                                className={input}
                                type="date"
                                min={bestMin}
                                max="2099-12-31"
                                value={data.best_before}
                                onChange={(e) => setData('best_before', e.target.value)}
                            />
                        </Field>

                        <DeliveryRulesLine rules={deliveryRules} className="sm:col-span-2" />
                    </div>

                    <div className="fl-panel flex flex-col gap-4 p-4 sm:p-6">
                        <div className="flex flex-col gap-1 text-sm font-semibold">
                            Product photo (optional)
                            <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed bg-[#F3FCF4] p-6 text-center dark:bg-neutral-800">
                                {preview ? (
                                    <img src={preview} alt="Preview" className="max-h-56 rounded-xl object-cover" />
                                ) : (
                                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#22C55E] text-[#0D3B2E]">
                                        <ImagePlus className="h-6 w-6" aria-hidden="true" />
                                    </span>
                                )}
                                <input
                                    ref={fileRef}
                                    type="file"
                                    accept="image/*"
                                    className="sr-only"
                                    onChange={(e) => setData('photo', e.target.files?.[0] ?? null)}
                                />
                                <div className="flex flex-wrap justify-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => fileRef.current?.click()}
                                        className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0D3B2E] px-5 text-sm font-bold text-[#22C55E] hover:bg-[#0a2f25]"
                                    >
                                        <Camera className="h-4 w-4" aria-hidden="true" />
                                        {preview ? 'Change photo' : 'Upload photo'}
                                    </button>
                                    {data.photo && (
                                        <button
                                            type="button"
                                            onClick={() => setData('photo', null)}
                                            className="inline-flex h-10 items-center rounded-full border px-5 text-sm font-semibold"
                                        >
                                            Remove
                                        </button>
                                    )}
                                </div>
                                <p className="text-muted-foreground text-xs font-normal">JPG or PNG, up to 4 MB. Clear photos sell faster.</p>
                            </div>
                            {errors.photo && <span className="text-xs font-normal text-red-600">{errors.photo}</span>}
                        </div>

                        <button
                            type="submit"
                            disabled={processing || missing.length > 0}
                            aria-describedby={missing.length ? 'still-needed' : undefined}
                            className="rounded-full bg-[#22C55E] py-3 text-sm font-bold text-[#0D3B2E] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {processing ? 'Saving…' : product ? 'Save changes' : 'Post product'}
                        </button>
                        {missing.length > 0 && (
                            <p id="still-needed" className="text-muted-foreground -mt-2 text-center text-xs">
                                Still needed: {missing.join(', ')}.
                            </p>
                        )}
                    </div>
                </div>
            </form>
        </AppLayout>
    );
}
