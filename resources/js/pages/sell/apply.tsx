import AppLayout from '@/layouts/app-layout';
import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent, ReactNode } from 'react';

const breadcrumbs = [{ title: 'Sell', href: '/sell/apply' }];

type Props = {
    status: 'pending' | 'approved' | 'rejected' | null;
    rejectionNote: string | null;
    submitted: string | null;
    prefillName: string;
};

const idTypes = ['National ID', "Driver's License", 'Passport', 'Voter\'s ID', 'Barangay ID', 'Other government ID'];

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
    return (
        <label className="flex flex-col gap-1 text-sm font-semibold">
            {label}
            {children}
            {error && <span className="text-xs font-normal text-red-600">{error}</span>}
        </label>
    );
}

const input =
    'h-11 rounded-xl border bg-white px-3 text-sm font-normal text-neutral-900 outline-none focus:border-[#0D3B2E] focus:ring-2 focus:ring-[#D4F34A] dark:bg-neutral-800 dark:text-white';
const fileInput =
    'text-sm font-normal file:mr-3 file:rounded-full file:border-0 file:bg-[#D4F34A] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#0D3B2E]';

export default function Apply({ status, rejectionNote, submitted, prefillName }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        full_name: prefillName ?? '',
        phone: '',
        farm_name: '',
        farm_address: '',
        crops: '',
        farm_size: '',
        id_type: idTypes[0],
        id_photo: null as File | null,
        farm_photo: null as File | null,
        agree: false as boolean,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/sell/apply', { forceFormData: true });
    };

    if (status === 'pending') {
        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <Head title="Sell" />
                <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 p-10 text-center">
                    <h1 className="text-2xl font-bold text-[#0D3B2E] dark:text-white">Application sent</h1>
                    <p className="text-sm text-muted-foreground">
                        Submitted {submitted}. An admin is reviewing your requirements. Once approved, your account gets the seller pages and you can start posting products.
                    </p>
                    <Link href="/dashboard" className="mt-2 rounded-full bg-[#D4F34A] px-6 py-2.5 text-sm font-bold text-[#0D3B2E]">Back to Home</Link>
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Sell" />
            <div className="mx-auto w-full max-w-2xl">
                <form onSubmit={submit} className="flex flex-col gap-5 rounded-2xl border bg-white p-6 shadow-sm sm:p-8 dark:bg-neutral-900">
                    <div>
                        <h1 className="text-2xl font-bold text-[#0D3B2E] dark:text-white">Apply to sell</h1>
                        <p className="text-sm text-muted-foreground">An admin reviews every application. Your ID is only visible to admins.</p>
                    </div>

                    {status === 'rejected' && (
                        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
                            Your last application was not approved{rejectionNote ? `: ${rejectionNote}` : '.'} You can fix the details and apply again.
                        </p>
                    )}

                    <div className="grid gap-4 md:grid-cols-2">
                        <Field label="Full name" error={errors.full_name}>
                            <input className={input} value={data.full_name} onChange={(e) => setData('full_name', e.target.value)} />
                        </Field>
                        <Field label="Phone number" error={errors.phone}>
                            <input className={input} value={data.phone} onChange={(e) => setData('phone', e.target.value)} />
                        </Field>
                        <Field label="Farm name" error={errors.farm_name}>
                            <input className={input} value={data.farm_name} onChange={(e) => setData('farm_name', e.target.value)} />
                        </Field>
                        <Field label="Farm size (optional)" error={errors.farm_size}>
                            <input className={input} placeholder="e.g. 2 hectares" value={data.farm_size} onChange={(e) => setData('farm_size', e.target.value)} />
                        </Field>
                    </div>

                    <Field label="Farm address" error={errors.farm_address}>
                        <input className={input} value={data.farm_address} onChange={(e) => setData('farm_address', e.target.value)} />
                    </Field>

                    <Field label="Crops you grow" error={errors.crops}>
                        <input className={input} placeholder="e.g. Tomatoes, eggplant, rice" value={data.crops} onChange={(e) => setData('crops', e.target.value)} />
                    </Field>

                    <div className="grid gap-4 md:grid-cols-2">
                        <Field label="Type of ID" error={errors.id_type}>
                            <select className={input} value={data.id_type} onChange={(e) => setData('id_type', e.target.value)}>
                                {idTypes.map((t) => <option key={t}>{t}</option>)}
                            </select>
                        </Field>
                        <Field label="Photo of your ID" error={errors.id_photo}>
                            <input type="file" accept="image/*" className={fileInput} onChange={(e) => setData('id_photo', e.target.files?.[0] ?? null)} />
                        </Field>
                    </div>

                    <Field label="Photo of your farm (optional)" error={errors.farm_photo}>
                        <input type="file" accept="image/*" className={fileInput} onChange={(e) => setData('farm_photo', e.target.files?.[0] ?? null)} />
                    </Field>

                    <label className="flex items-start gap-2 text-sm">
                        <input type="checkbox" className="mt-1" checked={data.agree} onChange={(e) => setData('agree', e.target.checked)} />
                        <span>I confirm the details above are true and I agree to FarmLinked selling rules.</span>
                    </label>
                    {errors.agree && <span className="text-xs text-red-600">{errors.agree}</span>}

                    <button
                        type="submit"
                        disabled={processing}
                        className="h-12 rounded-full bg-[#0D3B2E] text-sm font-bold text-white hover:bg-[#0a2f25] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {processing ? 'Sending…' : 'Send application'}
                    </button>
                </form>

            </div>
        </AppLayout>
    );
}
