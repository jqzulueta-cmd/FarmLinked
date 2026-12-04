import AppLayout from '@/layouts/app-layout';
import { phoneDigits } from '@/lib/limits';
import { Head, Link, useForm } from '@inertiajs/react';
import { Store, Truck } from 'lucide-react';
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
const steps = ['Send this form', 'An admin checks your ID', 'Any seller can give you deliveries'];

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

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
    return (
        <fieldset className="fl-panel flex flex-col gap-4 p-5 sm:p-6">
            <legend className="sr-only">{title}</legend>
            <h2 aria-hidden className="flex items-center gap-3 text-base font-bold">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#22C55E] text-xs text-[#052e16]">{n}</span>
                {title}
            </h2>
            {children}
        </fieldset>
    );
}

/** Where the applicant is in the 3 steps (1-based). */
function Steps({ at }: { at: number }) {
    return (
        <ol className="grid gap-2 sm:grid-cols-3">
            {steps.map((s, i) => (
                <li
                    key={s}
                    aria-current={i + 1 === at ? 'step' : undefined}
                    className={`fl-panel flex items-center gap-3 p-3 text-sm ${i + 1 === at ? 'border-[#22C55E] font-semibold' : 'text-muted-foreground'}`}
                >
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i + 1 <= at ? 'bg-[#22C55E] text-[#052e16]' : 'border'}`}>
                        {i + 1}
                    </span>
                    {s}
                </li>
            ))}
        </ol>
    );
}

const input = 'fl-input font-normal';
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
                <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
                    <div className="flex flex-col items-center gap-3 pt-6 text-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
                            <Truck className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <h1 className="fl-title">Application sent</h1>
                        <p className="text-sm text-muted-foreground">
                            Submitted {submitted}. An admin is checking your ID and license. Once approved, your account opens the courier page and any
                            seller can give you deliveries.
                        </p>
                    </div>
                    <Steps at={2} />
                    <Link href="/dashboard" className="mx-auto rounded-full bg-[#22C55E] px-6 py-2.5 text-sm font-bold text-[#0D3B2E]">
                        Back to Home
                    </Link>
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Deliver" />
            <form onSubmit={submit} className="mx-auto flex w-full max-w-2xl flex-col gap-5">
                <div>
                    <h1 className="fl-title">Become a FarmLinked courier</h1>
                    <p className="mt-1 text-sm text-muted-foreground">Deliver farm orders to buyers near you and earn the delivery fee.</p>
                </div>

                {/* the two ways to become a courier, so people pick the right one before filling anything in */}
                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="fl-panel flex gap-3 p-4 text-sm">
                        <Store className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <div>
                            <p className="font-semibold">Delivering for one seller you know?</p>
                            <p className="text-muted-foreground">
                                Don't apply here. Ask that seller to add you on their Delivery page. They give you a login, and you deliver only their
                                orders.
                            </p>
                        </div>
                    </div>
                    <div className="fl-panel flex gap-3 border-[#22C55E] p-4 text-sm">
                        <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" aria-hidden="true" />
                        <div>
                            <p className="font-semibold">Want to deliver for any seller?</p>
                            <p className="text-muted-foreground">Apply below. Once an admin approves you, every seller on FarmLinked can pick you.</p>
                        </div>
                    </div>
                </div>

                <Steps at={1} />

                <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900">
                    Heads up: this account becomes a courier account, so you can no longer shop from it.
                </p>

                {status === 'rejected' && (
                    <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
                        Your last application was not approved{rejectionNote ? `: ${rejectionNote}` : '.'} You can fix the details and apply again.
                    </p>
                )}

                <Section n={1} title="About you">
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
                </Section>

                <Section n={2} title="Your vehicle">
                    <div role="group" aria-label="Vehicle" className="flex flex-wrap gap-2">
                        {vehicles.map((v) => (
                            <button key={v} type="button" aria-pressed={data.vehicle === v} onClick={() => setData('vehicle', v)} className="fl-chip">
                                {v}
                            </button>
                        ))}
                    </div>
                    {errors.vehicle && <span className="text-xs text-red-600">{errors.vehicle}</span>}
                    {bike ? (
                        <p className="text-sm text-muted-foreground">Bicycles need no plate number or driver's license.</p>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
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
                            <Field label="Photo of your driver's license" required error={errors.license_photo}>
                                <input
                                    required
                                    type="file"
                                    accept="image/*"
                                    className={fileInput}
                                    onChange={(e) => setData('license_photo', e.target.files?.[0] ?? null)}
                                />
                            </Field>
                        </div>
                    )}
                </Section>

                <Section n={3} title="Prove it's you">
                    <div className="space-y-1 rounded-xl bg-[#22C55E]/15 p-3 text-sm">
                        <p>
                            Buyers open their door to couriers, so we check that you're a real person. Only admins can see your ID.{' '}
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
                </Section>

                <Section n={4} title="Agree and send">
                    <label className="flex items-start gap-2 text-sm">
                        <input type="checkbox" required className="mt-1" checked={data.agree} onChange={(e) => setData('agree', e.target.checked)} />
                        <span>
                            I confirm the details above are true and I agree to FarmLinked delivery rules.
                            <Star />
                        </span>
                    </label>
                    {errors.agree && <span className="text-xs text-red-600">{errors.agree}</span>}
                    <label className="flex items-start gap-2 text-sm">
                        <input type="checkbox" required className="mt-1" checked={data.consent_id} onChange={(e) => setData('consent_id', e.target.checked)} />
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
                        className="h-12 rounded-full bg-[#0D3B2E] text-sm font-bold text-[#22C55E] hover:bg-[#1B4E3E] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {processing ? 'Sending…' : 'Send application'}
                    </button>
                    {missing.length > 0 && (
                        <p id="still-needed" className="-mt-2 text-center text-xs text-muted-foreground">
                            Still needed: {missing.join(', ')}.
                        </p>
                    )}
                </Section>
            </form>
        </AppLayout>
    );
}
