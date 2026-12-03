import { phoneDigits } from '@/lib/limits';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, useForm } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, type FormEvent, type ReactNode } from 'react';

const breadcrumbs = [{ title: 'Sell', href: '/sell/apply' }];

type Props = {
    status: 'pending' | 'approved' | 'rejected' | null;
    rejectionNote: string | null;
    submitted: string | null;
    prefillName: string;
    prefillPhone: string | null;
    categories: string[];
};

const idTypes = ['National ID', "Driver's License", 'Passport', 'Voter\'s ID', 'Barangay ID', 'Other government ID'];

/** Red star for required fields. Screen readers hear "required" from the input itself. */
const Star = () => <span className="text-red-600" aria-hidden="true"> *</span>;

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
/** Dropdown where more than one choice can be ticked. Not wrapped in Field: a label cannot hold other labels. */
function MultiSelect({ label, options, value, onChange, error }: { label: string; options: string[]; value: string[]; onChange: (v: string[]) => void; error?: string }) {
    const box = useRef<HTMLDetailsElement>(null);

    // close when tapping outside or pressing Escape
    useEffect(() => {
        const close = (e: Event) => {
            if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) box.current?.removeAttribute('open');
        };
        document.addEventListener('pointerdown', close);
        document.addEventListener('keydown', close);
        return () => {
            document.removeEventListener('pointerdown', close);
            document.removeEventListener('keydown', close);
        };
    }, []);

    // keep the list order, not the order of ticking
    const toggle = (o: string) => onChange(options.filter((x) => (x === o ? !value.includes(o) : value.includes(x))));

    return (
        <div className="flex flex-col gap-1 text-sm font-semibold">
            <span id="sells-label">
                {label}
                <Star />
                <span className="sr-only"> (required)</span>
            </span>
            <details ref={box} className="group">
                <summary aria-labelledby="sells-label" className={`${input} flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden`}>
                    <span className={`truncate ${value.length ? '' : 'text-neutral-500'}`}>{value.length ? value.join(', ') : 'Choose one or more'}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="mt-1 max-h-64 overflow-y-auto rounded-xl border bg-white p-1 font-normal text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-white">
                    {options.map((o) => (
                        <label key={o} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 hover:bg-[#F3FCF4] dark:hover:bg-neutral-700">
                            <input type="checkbox" className="h-4 w-4 accent-[#0D3B2E]" checked={value.includes(o)} onChange={() => toggle(o)} />
                            {o}
                        </label>
                    ))}
                </div>
            </details>
            {error && <span className="text-xs font-normal text-red-600">{error}</span>}
        </div>
    );
}

const fileInput =
    'text-sm font-normal file:mr-3 file:rounded-full file:border-0 file:bg-[#22C55E] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#0D3B2E]';

export default function Apply({ status, rejectionNote, submitted, prefillName, prefillPhone, categories }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        full_name: prefillName ?? '',
        phone: prefillPhone ?? '',
        farm_name: '',
        farm_address: '',
        crops: [] as string[],
        other_crop: '',
        farm_size: '',
        id_type: idTypes[0],
        id_photo: null as File | null,
        farm_photo: null as File | null,
        agree: false as boolean,
        consent_id: false as boolean,
    });

    // what is still empty; the server checks the same things again
    const missing = [
        !data.full_name.trim() && 'full name',
        data.phone.length !== 11 && '11-digit phone number',
        !data.farm_address.trim() && 'farm address',
        data.crops.length === 0 && 'what you will sell',
        data.crops.includes('Other') && !data.other_crop.trim() && 'what "Other" is',
        !data.id_photo && 'photo of your ID',
        !(data.agree && data.consent_id) && 'both checkboxes',
    ].filter(Boolean) as string[];

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (missing.length) return;
        post('/sell/apply', { forceFormData: true });
    };

    if (status === 'pending') {
        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <Head title="Sell" />
                <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 p-10 text-center">
                    <h1 className="fl-title">Application sent</h1>
                    <p className="text-sm text-muted-foreground">
                        Submitted {submitted}. An admin is reviewing your requirements. Once approved, your account gets the seller pages and you can start posting products.
                    </p>
                    <Link href="/dashboard" className="mt-2 rounded-full bg-[#22C55E] px-6 py-2.5 text-sm font-bold text-[#0D3B2E]">Back to Home</Link>
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Sell" />
            <div className="mx-auto w-full max-w-2xl">
                <form onSubmit={submit} className="flex flex-col gap-5 fl-panel p-6 shadow-sm sm:p-8 dark:bg-neutral-900">
                    <div>
                        <h1 className="fl-title">Apply to sell</h1>
                        <p className="text-sm text-muted-foreground">An admin reviews every application. Your ID is only visible to admins.</p>
                        <p className="mt-1 text-xs text-muted-foreground">Fields with <span className="text-red-600">*</span> are required.</p>
                    </div>

                    {status === 'rejected' && (
                        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
                            Your last application was not approved{rejectionNote ? `: ${rejectionNote}` : '.'} You can fix the details and apply again.
                        </p>
                    )}

                    <div className="grid gap-4 md:grid-cols-2">
                        <Field label="Full name" required error={errors.full_name}>
                            <input required className={input} value={data.full_name} onChange={(e) => setData('full_name', e.target.value)} />
                        </Field>
                        <Field label="Phone number" required error={errors.phone}>
                            <input required className={input} value={data.phone} type="tel" inputMode="numeric" placeholder="09xx xxx xxxx" onChange={(e) => setData('phone', phoneDigits(e.target.value))} />
                        </Field>
                        <Field label="Farm name (optional)" error={errors.farm_name}>
                            <input className={input} placeholder="Leave blank to use your name" value={data.farm_name} onChange={(e) => setData('farm_name', e.target.value)} />
                        </Field>
                        <Field label="Farm size (optional)" error={errors.farm_size}>
                            <input className={input} placeholder="e.g. 2 hectares" value={data.farm_size} onChange={(e) => setData('farm_size', e.target.value)} />
                        </Field>
                    </div>

                    <Field label="Farm address" required error={errors.farm_address}>
                        <input required className={input} autoComplete="off" placeholder="Street, barangay, city or town, province" value={data.farm_address} onChange={(e) => setData('farm_address', e.target.value)} />
                    </Field>

                    <MultiSelect label="What will you sell?" options={[...categories, 'Other']} value={data.crops} onChange={(v) => setData('crops', v)} error={errors.crops} />

                    {data.crops.includes('Other') && (
                        <Field label="Please specify" required error={errors.other_crop}>
                            <input className={input} required maxLength={80} placeholder="e.g. Honey, coconut" value={data.other_crop} onChange={(e) => setData('other_crop', e.target.value)} />
                        </Field>
                    )}

                    <div className="space-y-1 rounded-xl bg-[#22C55E]/30 p-3 text-sm dark:bg-[#22C55E]/10">
                        <p className="font-semibold">Why we ask for your ID</p>
                        <p>
                            To check that sellers are real people. Only admins can view it. It is kept until you ask for it to be deleted.{' '}
                            <a href="/privacy" target="_blank" className="font-semibold underline">Privacy Policy</a>
                        </p>
                        <p className="font-semibold text-red-700 dark:text-red-300">Demo only: use a sample ID, not your real one.</p>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <Field label="Type of ID" required error={errors.id_type}>
                            <select required className={input} value={data.id_type} onChange={(e) => setData('id_type', e.target.value)}>
                                {idTypes.map((t) => <option key={t}>{t}</option>)}
                            </select>
                        </Field>
                        <Field label="Photo of your ID" required error={errors.id_photo}>
                            <input required type="file" accept="image/*" className={fileInput} onChange={(e) => setData('id_photo', e.target.files?.[0] ?? null)} />
                        </Field>
                    </div>

                    <Field label="Photo of your farm (optional)" error={errors.farm_photo}>
                        <input type="file" accept="image/*" className={fileInput} onChange={(e) => setData('farm_photo', e.target.files?.[0] ?? null)} />
                    </Field>

                    <label className="flex items-start gap-2 text-sm">
                        <input type="checkbox" required className="mt-1" checked={data.agree} onChange={(e) => setData('agree', e.target.checked)} />
                        <span>I confirm the details above are true and I agree to FarmLinked selling rules.<Star /></span>
                    </label>
                    {errors.agree && <span className="text-xs text-red-600">{errors.agree}</span>}
                    <label className="flex items-start gap-2 text-sm">
                        <input type="checkbox" required className="mt-1" checked={data.consent_id} onChange={(e) => setData('consent_id', e.target.checked)} />
                        <span>I consent to FarmLinked collecting and checking my ID to verify me as a seller.<Star /></span>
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
                        <p id="still-needed" className="-mt-2 text-center text-xs text-muted-foreground">
                            Still needed: {missing.join(', ')}.
                        </p>
                    )}
                </form>

            </div>
        </AppLayout>
    );
}
