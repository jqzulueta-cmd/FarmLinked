import ProductUnitFields from '@/components/product-unit-fields';
import AppLayout from '@/layouts/app-layout';
import { unitLabel } from '@/lib/units';
import { Head, useForm } from '@inertiajs/react';
import { Camera, ImagePlus } from 'lucide-react';
import { useMemo, useRef } from 'react';
import type { FormEvent, ReactNode } from 'react';

const breadcrumbs = [
    { title: 'My Products', href: '/farmer/products' },
    { title: 'Add Product', href: '/farmer/products/create' },
];

const input =
    'rounded-xl border bg-white px-3 py-2 text-sm font-normal text-neutral-900 outline-none focus:border-[#0D3B2E] focus:ring-2 focus:ring-[#D4F34A] dark:bg-neutral-800 dark:text-white';

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
    return (
        <label className="flex flex-col gap-1 text-sm font-semibold">
            {label}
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
    harvest_date: string;
    photo: string | null;
};

// one page for both: Add product, and Edit product when `product` is given
export default function ProductCreate({ categories, eggSizes, product }: { categories: Record<string, string[]>; eggSizes: Record<string, number>; product?: Editing }) {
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
        harvest_date: product?.harvest_date ?? '',
        photo: null as File | null,
    });

    const fileRef = useRef<HTMLInputElement>(null);
    const preview = useMemo(() => (data.photo ? URL.createObjectURL(data.photo) : (product?.photo ?? null)), [data.photo, product?.photo]);
    const mainUnit = unitLabel(data.unit) || 'unit';

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (!product) return post('/farmer/products', { forceFormData: true });
        transform((d) => ({ ...d, _method: 'put' })); // file uploads must be POST; Laravel reads _method as PUT
        post(`/farmer/products/${product.id}`, { forceFormData: true });
    };

    return (
        <AppLayout breadcrumbs={product ? [breadcrumbs[0], { title: 'Edit Product', href: `/farmer/products/${product.id}/edit` }] : breadcrumbs}>
            <Head title={product ? "Edit Product" : "Add Product"} />
            <form onSubmit={submit} className="mx-auto flex w-full max-w-2xl flex-col gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-[#0D3B2E] dark:text-white">{product ? "Edit product" : "Add product"}</h1>
                    <p className="text-sm text-muted-foreground">{product ? "Changes show to buyers right away. Orders already placed keep their old price." : "This will be posted on the Home feed for buyers."}</p>
                </div>

                <Field label="Product name" error={errors.name}>
                    <input className={input} placeholder="e.g. Fresh tomatoes" value={data.name} onChange={(e) => setData('name', e.target.value)} />
                </Field>

                <Field label="Description (optional)" error={errors.description}>
                    <textarea className={input} rows={3} value={data.description} onChange={(e) => setData('description', e.target.value)} />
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
                />

                {data.category === 'Eggs' && (
                    <fieldset className="flex flex-col gap-2 text-sm font-semibold">
                        <legend className="mb-1">Egg size</legend>
                        <div className="flex flex-wrap gap-2">
                            {Object.entries(eggSizes).map(([size, kg]) => (
                                <label
                                    key={size}
                                    className={`cursor-pointer rounded-full border px-4 py-2 font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#D4F34A] ${
                                        data.size === size ? 'border-[#0D3B2E] bg-[#D4F34A] text-[#0D3B2E]' : 'bg-white dark:bg-neutral-800'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="size"
                                        value={size}
                                        checked={data.size === size}
                                        // weight follows the main unit: a tray holds 30 eggs
                                        onChange={() => setData({ ...data, size, kg_per_base: data.unit === 'tray' ? Math.round(kg * 30 * 1000) / 1000 : kg })}
                                        className="sr-only"
                                    />
                                    {size}
                                </label>
                            ))}
                        </div>
                        <span className="text-xs font-normal text-muted-foreground">
                            Applies to pieces and trays. Picking a size fills in the weight per piece; change it if yours differ. Selling several sizes? Post one
                            listing per size.
                        </span>
                        {errors.size && <span className="text-xs font-normal text-red-600">{errors.size}</span>}
                    </fieldset>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={`Price per ${mainUnit} (₱)`} error={errors.price}>
                        <input className={input} type="number" min="0" step="0.01" value={data.price} onChange={(e) => setData('price', e.target.value)} />
                    </Field>
                    <Field label={`Stock available (${mainUnit})`} error={errors.stock}>
                        <input className={input} type="number" min="0" step="0.01" value={data.stock} onChange={(e) => setData('stock', e.target.value)} />
                    </Field>
                </div>

                <Field label="Harvest date (optional)" error={errors.harvest_date}>
                    <input className={input} type="date" value={data.harvest_date} onChange={(e) => setData('harvest_date', e.target.value)} />
                </Field>

                <div className="flex flex-col gap-1 text-sm font-semibold">
                    Product photo (optional)
                    <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed bg-white p-5 text-center dark:bg-neutral-900">
                        {preview ? (
                            <img src={preview} alt="Preview" className="max-h-56 rounded-xl object-cover" />
                        ) : (
                            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D4F34A] text-[#0D3B2E]">
                                <ImagePlus className="h-6 w-6" aria-hidden="true" />
                            </span>
                        )}
                        <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => setData('photo', e.target.files?.[0] ?? null)} />
                        <div className="flex flex-wrap justify-center gap-2">
                            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0D3B2E] px-5 text-sm font-bold text-[#D4F34A] hover:bg-[#0a2f25]">
                                <Camera className="h-4 w-4" aria-hidden="true" />
                                {preview ? 'Change photo' : 'Upload photo'}
                            </button>
                            {data.photo && (
                                <button type="button" onClick={() => setData('photo', null)} className="inline-flex h-10 items-center rounded-full border px-5 text-sm font-semibold">
                                    Remove
                                </button>
                            )}
                        </div>
                        <p className="text-xs font-normal text-muted-foreground">JPG or PNG, up to 4 MB. Clear photos sell faster.</p>
                    </div>
                    {errors.photo && <span className="text-xs font-normal text-red-600">{errors.photo}</span>}
                </div>

                <button type="submit" disabled={processing} className="rounded-full bg-[#0D3B2E] py-3 text-sm font-bold text-white disabled:opacity-60">
                    {processing ? 'Saving…' : product ? 'Save changes' : 'Post product'}
                </button>
            </form>
        </AppLayout>
    );
}