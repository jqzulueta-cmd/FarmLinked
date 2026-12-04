import AppLayout from '@/layouts/app-layout';
import { phoneDigits } from '@/lib/limits';
import { Head, Link, useForm } from '@inertiajs/react';
import { Truck } from 'lucide-react';
import { type FormEvent, type ReactNode } from 'react';

const breadcrumbs = [{ title: 'Deliver', href: '/deliver/apply' }];

type Props = {
    status: 'pending' | 'approved' | 'rejected' | null;
    rejectionNote: string | null;
    submitted: string | null;
    prefillName: string;
    prefillPhone: string | null;
    vehicles: string[];
};

const idTypes = ['National ID', "Driver's License", 'Passport', "Voter's ID", 'Barangay ID', 'Other government ID'];

/** Red star for required fields. Screen readers hear "required" from the input itself. */
const Star = () => (
    <span className="text-red-600" aria-hidden="true">
        {' '}
        *
    </span>
);

function Field({ label, error, required, children }: { label: string; error?: string; required?: boolean; children: ReactNode }) {
    return (
        <label className="flex flex-col gap-1 text-sm font-semibold">
            <span>
                {label}
                {required && <Star />}
            </span>
            {children}
            {error && <span className="text-xs font-normal text-red-600">{error}</span>}
        </label>
    );
}

const input =
    'h-11 rounded-xl border bg-white px-3 text-sm font-normal text-neutral-900 outline-none focus:border-[#0D3B2E] focus:ring-2 focus:ring-[#22C55E] dark:bg-neutral-800 dark:text-white';
const fileInput =
    'text-sm font-normal file:mr-3 file:rounded-full file:border-0 file:bg-[#22C55E] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#0D3B2E]';

export default function DeliverApply({ status, rejectionNote, submitted, prefillName, prefillPhone, vehicles }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        full_name: prefillName ?? '',
        phone: prefillPhone ?? '',
        vehicle: vehicles[0],
        plate: '',
        area: '',
        id_type: idTypes[0],
        id_photo: null as File | null,
        license_photo: null as File | null,
        agree: false as boolean,
        consent_id: false as boolean,
    });
    const bike = data.vehicle === 'Bicycle'; // no plate or license needed

    // what is still empty; the server checks the same things again
    const missing = [
        !data.full_name.trim() && 'full name',
        data.phone.length !== 11 && '11-digit phone number',
        !bike && !data.plate.trim() && 'plate number',
        !data.area.trim() && 'area you cover',
        !data.id_photo && 'photo of your ID',
        !bike && !data.license_photo && "photo of your driver's license",
        !(data.agree && data.consent_id) && 'both checkboxes',
    ].filter(Boolean) as string[];

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (missing.length) return;
        post('/deliver/apply', { forceFormData: true });
    };

    if (status === 'pending') {
        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <Head title="Deliver" />
                <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 p-10 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
                        <Truck className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <h1 className="fl-title">Application sent</h1>
                    <p className="text-muted-foreground text-sm">
                        Submitted {submitted}. An admin is checking your ID and license. Once approved, your account opens the courier portal and
                        sellers can hand you deliveries.
                    </p>
                    <Link href="/dashboard" className="mt-2 rounded-full bg-[#22C55E] px-6 py-2.5 text-sm font-bold text-[#0D3B2E]">
                        Back to Home
                    </Link>
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Deliver" />
            <div className="mx-auto w-full max-w-2xl">
                <form onSubmit={submit} className="fl-panel flex flex-col gap-5 p-6 shadow-sm sm:p-8 dark:bg-neutral-900">
                    <div>
                        <h1 className="fl-title">Deliver with FarmLinked</h1>
                        <p className="text-muted-foreground text-sm">
                            Approved couriers can be picked by any seller to deliver orders and earn the delivery fee. Your account becomes a courier
                            account, so you will no longer shop from it.
                        </p>
                        <p className="text-muted-foreground mt-1 text-xs">
                            Fields with <span className="text-red-600">*</span> are required.
                        </p>
                    </div>

                    {status === 'rejected' && (
                        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
                            Your last application was not approved{rejectionNote ? `: ${rejectionNote}` : '.'} You can fix the details and apply
                            again.
                        </p>
                    )}

                    <div className="grid gap-4 md:grid-cols-2">
                        <Field label="Full name" required error={errors.full_name}>
                            <input required className={input} value={data.full_name} onChange={(e) => setData('full_name', e.target.value)} />
                        </Field>
                        <Field label="Phone number" required error={errors.phone}>
                            <input
                                required
                                className={input}
                                value={data.phone}
                                type="tel"
                                inputMode="numeric"
                                placeholder="09xx xxx xxxx"
                                onChange={(e) => setData('phone', phoneDigits(e.target.value))}
                            />
                        </Field>
                        <Field label="Vehicle" required error={errors.vehicle}>
                            <select required className={input} value={data.vehicle} onChange={(e) => setData('vehicle', e.target.value)}>
                                {vehicles.map((v) => (
                                    <option key={v}>{v}</option>
                                ))}
                            </select>
                        </Field>
                        {!bike && (
                            <Field label="Plate number" required error={errors.plate}>
                                <input
                                    required
                                    className={`${input} uppercase`}
                                    maxLength={20}
                                    placeholder="ABC 1234"
                                    value={data.plate}
                                    onChange={(e) => setData('plate', e.target.value)}
                                />
                            </Field>
                        )}
                    </div>

                    <Field label="Area you cover" required error={errors.area}>
                        <input
                            required
                            className={input}
                            autoComplete="off"
                            placeholder="Barangay, city or town, province"
                            value={data.area}
                            onChange={(e) => setData('area', e.target.value)}
                        />
                    </Field>

                    <div className="space-y-1 rounded-xl bg-[#22C55E]/30 p-3 text-sm dark:bg-[#22C55E]/10">
                        <p className="font-semibold">Why we ask for your ID</p>
                        <p>
                            To check that couriers are real people buyers can trust at their door. Only admins can view it.{' '}
                            <a href="/privacy" target="_blank" className="font-semibold underline">
                                Privacy Policy
                            </a>
                        </p>
                        <p className="font-semibold text-red-700 dark:text-red-300">Demo only: use a sample ID, not your real one.</p>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <Field label="Type of ID" required error={errors.id_type}>
                            <select required className={input} value={data.id_type} onChange={(e) => setData('id_type', e.target.value)}>
                                {idTypes.map((t) => (
                                    <option key={t}>{t}</option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Photo of your ID" required error={errors.id_photo}>
                            <input
                                required
                                type="file"
                                accept="image/*"
                                className={fileInput}
                                onChange={(e) => setData('id_photo', e.target.files?.[0] ?? null)}
                            />
                        </Field>
                    </div>

                    {!bike && (
                        <Field label="Photo of your driver's license" required error={errors.license_photo}>
                            <input
                                required
                                type="file"
                                accept="image/*"
                                className={fileInput}
                                onChange={(e) => setData('license_photo', e.target.files?.[0] ?? null)}
                            />
                        </Field>
                    )}

                    <label className="flex items-start gap-2 text-sm">
                        <input type="checkbox" required className="mt-1" checked={data.agree} onChange={(e) => setData('agree', e.target.checked)} />
                        <span>
                            I confirm the details above are true and I agree to FarmLinked delivery rules.
                            <Star />
                        </span>
                    </label>
                    {errors.agree && <span className="text-xs text-red-600">{errors.agree}</span>}
                    <label className="flex items-start gap-2 text-sm">
                        <input
                            type="checkbox"
                            required
                            className="mt-1"
                            checked={data.consent_id}
                            onChange={(e) => setData('consent_id', e.target.checked)}
                        />
                        <span>
                            I consent to FarmLinked collecting and checking my ID to verify me as a courier.
                            <Star />
                        </span>
                    </label>
                    {errors.consent_id && <span className="text-xs text-red-600">{errors.consent_id}</span>}

                    <button
                        type="submit"
                        disabled={processing || missing.length > 0}
                        aria-describedby={missing.length ? 'still-needed' : undefined}
                        className="h-12 rounded-full bg-[#0D3B2E] text-sm font-bold text-white hover:bg-[#0a2f25] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {processing ? 'Sending…' : 'Send application'}
                    </button>
                    {missing.length > 0 && (
                        <p id="still-needed" className="text-muted-foreground -mt-2 text-center text-xs">
                            Still needed: {missing.join(', ')}.
                        </p>
                    )}
                </form>
            </div>
        </AppLayout>
    );
}
