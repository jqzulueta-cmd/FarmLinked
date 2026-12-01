import ProductPlaceholder from '@/components/product-placeholder';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Camera, Eye, EyeOff, Leaf, Pencil, Plus, Trash2 } from 'lucide-react';

const breadcrumbs = [{ title: 'My Products', href: '/farmer/products' }];

type Product = { id: number; name: string; category: string | null; price: number; unit: string; stock: number; photo: string | null; status: string; posted: string };
type Props = { products: Product[] };

export default function FarmerProducts({ products }: Props) {
    const toggle = (p: Product) => router.patch(`/farmer/products/${p.id}/toggle`, {}, { preserveScroll: true });

    const remove = (p: Product) => {
        if (confirm(`Delete "${p.name}"? This cannot be undone.`)) {
            router.delete(`/farmer/products/${p.id}`, { preserveScroll: true });
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="My Products" />
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-[#0D3B2E] md:text-4xl dark:text-white">My Products</h1>
                        <p className="mt-1 text-muted-foreground">Active products appear on the Home feed. Hidden ones do not.</p>
                    </div>
                    <Link
                        href="/farmer/products/create"
                        className="inline-flex items-center gap-2 rounded-full bg-[#0D3B2E] px-6 py-3 text-sm font-bold text-[#D4F34A] transition hover:bg-[#0a2f25]"
                    >
                        <Plus className="h-4 w-4" />
                        Add product
                    </Link>
                </div>

                {products.length === 0 && (
                    <div className="rounded-3xl border bg-white py-16 text-center dark:bg-card">
                        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#D4F34A] text-[#0D3B2E]">
                            <Leaf className="h-7 w-7" />
                        </span>
                        <h2 className="mt-4 text-lg font-bold text-[#0D3B2E] dark:text-white">No products yet</h2>
                        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Post your first harvest so buyers can find it on the Home feed.</p>
                    </div>
                )}

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {products.map((p) => {
                        const active = p.status === 'active';
                        return (
                            <div key={p.id} className="overflow-hidden rounded-3xl border bg-white dark:bg-card">
                                <div className="relative aspect-[4/3] bg-[#E8EEE4]">
                                    {p.photo ? (
                                        <img src={p.photo} alt={p.name} className="h-full w-full object-cover" />
                                    ) : (
                                        <ProductPlaceholder category={p.category} />
                                    )}
                                    <label className="absolute right-3 bottom-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#0D3B2E] shadow-sm hover:bg-[#D4F34A]">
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
                                            active ? 'bg-[#D4F34A] text-[#0D3B2E]' : 'bg-white text-muted-foreground'
                                        }`}
                                    >
                                        {active ? 'Active' : 'Hidden'}
                                    </span>
                                </div>

                                <div className="p-5">
                                    <h3 className="truncate text-lg font-bold text-[#0D3B2E] dark:text-white">{p.name}</h3>
                                    <div className="mt-2 flex items-end justify-between gap-2">
                                        <p className="text-3xl font-bold tracking-tight text-[#0D3B2E] dark:text-white">
                                            ₱{p.price.toLocaleString()}
                                            <span className="ml-1 text-sm font-medium text-muted-foreground">/ {p.unit}</span>
                                        </p>
                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                p.stock > 0 ? 'bg-[#D4F34A]/60 text-[#0D3B2E]' : 'bg-red-50 text-red-700'
                                            }`}
                                        >
                                            {p.stock > 0 ? `${p.stock.toLocaleString()} in stock` : 'Out of stock'}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-xs text-muted-foreground">Posted {p.posted}</p>

                                    <div className={`mt-4 grid gap-2 ${p.status === 'removed' ? 'grid-cols-1' : 'grid-cols-3'}`}>
                                        {p.status !== 'removed' && (
                                            <Link
                                                href={`/farmer/products/${p.id}/edit`}
                                                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0D3B2E] py-2.5 text-sm font-semibold text-[#D4F34A] transition hover:bg-[#0a2f25]"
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