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

export default function ProductCreate({ categories }: { categories: Record<string, string[]> }) {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        description: '',
        category: '',
        unit: '',
        kg_per_base: '' as number | '',
        unit_options: {} as Record<string, number | ''>,
        price: '',
        stock: '',
        harvest_date: '',
        photo: null as File | null,
    });

    const fileRef = useRef<HTMLInputElement>(null);
    const preview = useMemo(() => (data.photo ? URL.createObjectURL(data.photo) : null), [data.photo]);
    const mainUnit = unitLabel(data.unit) || 'unit';

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/farmer/products', { forceFormData: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Add Product" />
            <form onSubmit={submit} className="mx-auto flex w-full max-w-2xl flex-col gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-[#0D3B2E] dark:text-white">Add product</h1>
                    <p className="text-sm text-muted-foreground">This will be posted on the Home feed for buyers.</p>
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
                            {preview && (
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
                    {processing ? 'Posting…' : 'Post product'}
                </button>
            </form>
        </AppLayout>
    );
}