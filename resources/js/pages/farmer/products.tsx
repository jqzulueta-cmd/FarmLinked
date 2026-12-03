import { confirmAsk } from '@/lib/ask';
import PageHeader from '@/components/page-header';
import ProductPlaceholder from '@/components/product-placeholder';
import { EmptyState, primaryButton } from '@/components/seller-ui';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Camera, Eye, EyeOff, Leaf, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs = [{ title: 'My Products', href: '/farmer/products' }];

type Product = { id: number; name: string; category: string | null; price: number; unit: string; stock: number; low: boolean; photo: string | null; status: string; posted: string; best_before: string | null };
type Props = { products: Product[] };

const FILTERS: { key: string; label: string; test: (p: Product) => boolean }[] = [
    { key: 'all', label: 'All', test: () => true },
    { key: 'active', label: 'Active', test: (p) => p.status === 'active' },
    { key: 'hidden', label: 'Hidden', test: (p) => p.status !== 'active' },
    { key: 'out', label: 'Out of stock', test: (p) => p.stock <= 0 },
];

export default function FarmerProducts({ products }: Props) {
    const [filter, setFilter] = useState('all');
    const shown = products.filter(FILTERS.find((f) => f.key === filter)!.test);
    const toggle = (p: Product) => router.patch(`/farmer/products/${p.id}/toggle`, {}, { preserveScroll: true });

    const remove = async (p: Product) => {
        if (await confirmAsk({ title: `Delete "${p.name}"?`, message: 'This cannot be undone.', action: 'Delete', danger: true })) {
            router.delete(`/farmer/products/${p.id}`, { preserveScroll: true });
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="My Products" />
            <div className="flex w-full flex-col gap-5">
                <PageHeader title="My Products" subtitle="Active products appear on the Home feed. Hidden ones do not.">
                    <Link href="/farmer/products/create" className={primaryButton}>
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Add product
                    </Link>
                </PageHeader>

                {products.length === 0 ? (
                    <EmptyState icon={Leaf} title="No products yet" text="Post your first harvest so buyers can find it on the Home feed." href="/farmer/products/create" action="Add product" />
                ) : (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                        {FILTERS.map((f) => (
                            <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)} className="fl-chip shrink-0">
                                {f.label} ({products.filter(f.test).length})
                            </button>
                        ))}
                    </div>
                )}
                {products.length > 0 && shown.length === 0 && <p className="fl-panel p-8 text-center text-sm text-muted-foreground">No products here.</p>}

                <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {shown.map((p) => {
                        const active = p.status === 'active';
                        return (
                            <div key={p.id} className="overflow-hidden fl-panel">
                                <div className="relative aspect-[4/3] bg-[#E8EEE4]">
                                    {p.photo ? (
                                        <img src={p.photo} alt={p.name} className="h-full w-full object-cover" />
                                    ) : (
                                        <ProductPlaceholder category={p.category} />
                                    )}
                                    <label className="absolute right-3 bottom-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#0D3B2E] shadow-sm hover:bg-[#22C55E]">
                                        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                                        {p.photo ? 'Change photo' : 'Add photo'}
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="sr-only"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) router.post(`/farmer/products/${p.id}/photo`, { photo: file }, { forceFormData: true, preserveScroll: true });
                                                e.target.value = '';
                                            }}
                                        />
                                    </label>
                                    <span
                                        className={`absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-semibold ${
                                            active ? 'bg-[#22C55E] text-[#0D3B2E]' : 'bg-white text-muted-foreground'
                                        }`}
                                    >
                                        {active ? 'Active' : 'Hidden'}
                                    </span>
                                </div>

                                <div className="p-4">
                                    <h3 className="truncate text-lg font-bold text-[#0D3B2E] dark:text-white">{p.name}</h3>
                                    <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
                                        <p className="text-2xl font-bold tracking-tight text-[#0D3B2E] dark:text-white">
                                            ₱{p.price.toLocaleString()}
                                            <span className="ml-1 text-sm font-medium text-muted-foreground">/ {p.unit}</span>
                                        </p>
                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                p.stock <= 0 ? 'bg-red-50 text-red-700' : p.low ? 'bg-amber-100 text-amber-800' : 'bg-[#22C55E]/60 text-[#0D3B2E]'
                                            }`}
                                        >
                                            {p.stock > 0 ? `${p.stock.toLocaleString()} in stock${p.low ? ' · running low' : ''}` : 'Out of stock'}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-xs text-muted-foreground">Posted {p.posted}</p>
                                    {p.best_before && (
                                        <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                                            Best before: {p.best_before}
                                        </p>
                                    )}

                                    <div className={`mt-4 grid gap-2 ${p.status === 'removed' ? 'grid-cols-1' : 'grid-cols-3'}`}>
                                        {p.status !== 'removed' && (
                                            <Link
                                                href={`/farmer/products/${p.id}/edit`}
                                                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0D3B2E] py-2.5 text-sm font-semibold text-[#22C55E] transition hover:bg-[#0a2f25]"
                                            >
                                                <Pencil className="h-4 w-4" />
                                                Edit
                                            </Link>
                                        )}
                                        <button
                                            hidden={p.status === 'removed'}
                                            type="button"
                                            onClick={() => toggle(p)}
                                            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#0D3B2E] py-2.5 text-sm font-semibold text-[#0D3B2E] transition hover:bg-[#0D3B2E]/5 dark:border-white/40 dark:text-white"
                                        >
                                            {active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                            {active ? 'Hide' : 'Show'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => remove(p)}
                                            className="inline-flex items-center justify-center gap-2 rounded-full border border-red-200 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </AppLayout>
    );
}