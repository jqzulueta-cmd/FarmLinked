import LocationMap from '@/components/location-map';
import Logo from '@/components/logo';
import { phoneDigits } from '@/lib/limits';
import type { SharedData } from '@/types';
import { useForm, usePage } from '@inertiajs/react';
import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';


// Colors used on this screen
//   main green  #0F5B3A     dark green (hover) #0B4A2F
//   mint        #E8F5EE     mint border        #BFE3CF
//   ink (text)  #14201A     muted text         #66756C
//   line        #E4E9E5     field background   #F6F8F6

// The terms text (edit the words here any time)
const TERMS_INTRO = 'Welcome to FarmLinked. By using this platform, you agree to the following terms:';
const TERMS = [
    { title: '1. Account Information', text: 'Users must provide accurate information and keep their accounts secure.' },
    { title: '2. Product Listings', text: 'Farmers and suppliers must provide accurate product details, including category, quantity, measurement unit, price, availability, and relevant harvest or expiration dates.' },
    { title: '3. Product Quality and Availability', text: 'Sellers are responsible for providing honest descriptions and updating listings when product availability, quality, or quantity changes. Perishable goods must be handled and stored appropriately.' },
    { title: '4. Transactions and Payments', text: 'Buyers and sellers must agree on the price, quantity, payment method, and delivery or pickup arrangements before confirming a transaction.' },
    { title: '5. Cancellations and Changes', text: 'Both parties must notify each other as soon as possible about cancellations, delays, or changes to confirmed orders.' },
    { title: '6. Proper Use', text: 'Users must not post false listings, commit fraud, or misuse the platform.' },
    { title: '7. Privacy', text: "Personal information will be handled according to FarmLinked's Privacy Policy and applicable data protection laws." },
    { title: '8. Platform Limitations', text: 'FarmLinked connects farmers, suppliers, and buyers but does not guarantee product availability, quality, or successful transactions.' },
];
const TERMS_END = 'By accepting these terms, you agree to use FarmLinked responsibly.';

// Small round icon shown above each heading
function Icon({ children }: { children: ReactNode }) {
    return (
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F5EE] text-[#0F5B3A]">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {children}
            </svg>
        </div>
    );
}

export default function OnboardingModal() {
    // Info from Laravel: the logged-in user and the "show setup?" flag
    const { auth, needsOnboarding } = usePage<SharedData & { needsOnboarding?: boolean }>().props;

    // Which step we are on: 1 = name, 2 = phone, 3 = address, 4 = terms
    const [step, setStep] = useState(1);
    const [error, setError] = useState('');
    const typed = useRef(false); // text the buyer typed is never replaced by the map

    // Has the buyer scrolled to the bottom of the terms?
    const [readAll, setReadAll] = useState(false);
    const termsRef = useRef<HTMLDivElement>(null);

    // The things the buyer fills out
    const form = useForm({
        name: auth.user.name || '',
        phone: '',
        address: '',
        landmark: '',
        address_lat: null as number | null,
        address_lng: null as number | null,
        terms: false as boolean,
    });

    // If Laravel finds a mistake, go back to the step that has it
    useEffect(() => {
        if (form.errors.name) setStep(1);
        else if (form.errors.phone) setStep(2);
        else if (form.errors.address || form.errors.landmark || form.errors.address_lat) setStep(3);
    }, [form.errors]);

    // Check if the terms box is scrolled to the bottom
    function checkScroll() {
        const box = termsRef.current;
        if (box && box.scrollTop + box.clientHeight >= box.scrollHeight - 8) {
            setReadAll(true);
        }
    }
    useEffect(() => {
        if (step === 4) checkScroll();
    }, [step]);

    // Not needed? Show nothing.
    if (!needsOnboarding || typeof document === 'undefined') {
        return null;
    }

    // Clicking Continue on each step
    function next(e: FormEvent) {
        e.preventDefault();
        setError('');

        if (step === 1) {
            if (form.data.name.trim() === '') {
                setError('Please enter your name to continue.');
                return;
            }
            setStep(2);
        } else if (step === 2) {
            const digits = form.data.phone.replace(/\s/g, '');
            if (digits !== '' && !/^\d{11}$/.test(digits)) {
                setError('Enter an 11-digit number, like 09171234567.');
                return;
            }
            setStep(3);
        } else if (step === 3) {
            if (form.data.address_lat !== null && form.data.address.trim() === '') {
                setError('Type your address, or press Skip.');
                return;
            }
            setStep(4);
        } else {
            // Last step: the box must be ticked, then save everything
            if (!form.data.terms) return;
            form.transform((data) => ({ ...data, phone: data.phone.replace(/\s/g, '') }));
            form.post('/onboarding');
        }
    }

    // Skip (only on phone and address)
    function skip() {
        setError('');
        if (step === 2) form.setData('phone', '');
        if (step === 3) typed.current = false;
        if (step === 3) form.setData((d) => ({ ...d, address: '', landmark: '', address_lat: null, address_lng: null }));
        setStep(step + 1);
    }

    function back() {
        setError('');
        setStep(step - 1);
    }

    // Styles
    const label = 'mb-2 block text-sm font-semibold text-[#14201A]';
    const field =
        'w-full rounded-xl border border-[#E4E9E5] bg-[#F6F8F6] px-4 py-3.5 text-base text-[#14201A] placeholder:text-[#9AA7A0] transition focus:border-[#0F5B3A] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0F5B3A]/15';
    const heading = 'text-3xl font-bold leading-tight tracking-tight text-[#14201A] sm:text-4xl';
    const sub = 'mb-8 mt-3 text-base leading-relaxed text-[#66756C]';

    // placed directly in <body> so the menu bars cannot sit on top of it
    return createPortal(
        <div className="fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-white text-[#14201A]">
            {/* Progress line at the very top */}
            <div className="fixed inset-x-0 top-0 z-10 h-1 bg-[#E4E9E5]">
                <div className="h-full bg-[#0F5B3A] transition-all duration-300" style={{ width: `${(step / 4) * 100}%` }} />
            </div>

            {/* Top bar: logo on the left, Skip button on the right */}
            <header className="flex items-center justify-between px-5 pb-2 pt-6 sm:px-10">
                <Logo tone="dark" />

                <div className="flex items-center gap-3">
                    <span className="hidden rounded-full bg-[#F6F8F6] px-3 py-1.5 text-xs font-medium text-[#66756C] sm:inline-block">
                        Step {step} of 4
                    </span>

                    {(step === 2 || step === 3) && (
                        <button
                            type="button"
                            onClick={skip}
                            className="rounded-full border border-[#D5DDD8] bg-white px-6 py-2.5 text-sm font-semibold text-[#14201A] transition hover:bg-[#F6F8F6]"
                        >
                            Skip
                        </button>
                    )}
                </div>
            </header>

            {/* Main content */}
            <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-10">
                <form onSubmit={next} className="w-full max-w-md">
                    {/* STEP 1: Name (cannot skip) */}
                    {step === 1 && (
                        <div>
                            <Icon>
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                <circle cx="12" cy="7" r="4" />
                            </Icon>
                            <h1 className={heading}>What’s your name?</h1>
                            <p className={sub}>Farmers will see this name on your orders.</p>
                            <label htmlFor="ob-name" className={label}>Full name</label>
                            <input
                                id="ob-name"
                                autoFocus
                                className={field}
                                placeholder="Juan Dela Cruz"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                            />
                        </div>
                    )}

                    {/* STEP 2: Phone (can skip) */}
                    {step === 2 && (
                        <div>
                            <Icon>
                                <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
                            </Icon>
                            <h1 className={heading}>Your contact number</h1>
                            <p className={sub}>Farmers and riders use it for delivery updates. You can add it later.</p>
                            <label htmlFor="ob-phone" className={label}>Phone number</label>
                            <input
                                id="ob-phone"
                                autoFocus
                                type="tel"
                                inputMode="numeric"
                                className={field}
                                placeholder="09xx xxx xxxx"
                                value={form.data.phone}
                                onChange={(e) => form.setData('phone', phoneDigits(e.target.value))}
                            />
                        </div>
                    )}

                    {/* STEP 3: Address (can skip) */}
                    {step === 3 && (
                        <div>
                            <Icon>
                                <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" />
                                <circle cx="12" cy="10" r="3" />
                            </Icon>
                            <h1 className={heading}>Where should we deliver?</h1>
                            <p className={sub}>Type your address and tap the map to pin your place. You can add it later.</p>
                            <LocationMap
                                initial={form.data.address_lat !== null && form.data.address_lng !== null ? { lat: form.data.address_lat, lng: form.data.address_lng } : null}
                                onAddress={(a) => {
                                    if (!typed.current) form.setData((d) => ({ ...d, address: a.slice(0, 500) }));
                                }}
                                onPin={(lat, lng) => form.setData((d) => ({ ...d, address_lat: lat, address_lng: lng, address: typed.current ? d.address : '' }))}
                            />
                            <label htmlFor="ob-address" className={`${label} mt-4`}>Delivery address</label>
                            <textarea
                                id="ob-address"
                                rows={2}
                                className={field}
                                maxLength={500}
                                placeholder="Type your address, or pin the map to fill this"
                                value={form.data.address}
                                onChange={(e) => {
                                    typed.current = e.target.value.trim() !== '';
                                    form.setData('address', e.target.value);
                                }}
                            />
                            <label htmlFor="ob-landmark" className={`${label} mt-4`}>House no. and landmark</label>
                            <input
                                id="ob-landmark"
                                maxLength={150}
                                className={field}
                                placeholder="e.g. Blk 2 Lot 5, beside the chapel"
                                value={form.data.landmark}
                                onChange={(e) => form.setData('landmark', e.target.value)}
                            />
                        </div>
                    )}

                    {/* STEP 4: Terms (scroll to the bottom, then tick the box) */}
                    {step === 4 && (
                        <div>
                            <Icon>
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                <path d="m9 12 2 2 4-4" />
                            </Icon>
                            <h1 className={heading}>Terms and Conditions</h1>
                            <p className={sub}>Please read them to the end before you continue.</p>

                            {/* Status pill */}
                            <div className="mb-3 flex items-center justify-between">
                                <span className="text-sm font-semibold">FarmLinked terms of use</span>
                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                        readAll ? 'bg-[#E8F5EE] text-[#0F5B3A]' : 'bg-[#F6F8F6] text-[#66756C]'
                                    }`}
                                >
                                    {readAll ? '✓ Finished reading' : 'Scroll to the end'}
                                </span>
                            </div>

                            {/* Scrollable terms */}
                            <div className="relative">
                                <div
                                    ref={termsRef}
                                    onScroll={checkScroll}
                                    className="h-72 overflow-y-auto rounded-2xl border border-[#E4E9E5] p-5 text-sm leading-relaxed text-[#44524A]"
                                >
                                    <p className="mb-5">{TERMS_INTRO}</p>
                                    {TERMS.map((t) => (
                                        <div key={t.title} className="mb-5">
                                            <h3 className="mb-1 font-semibold text-[#14201A]">{t.title}</h3>
                                            <p>{t.text}</p>
                                        </div>
                                    ))}
                                    <p className="font-semibold text-[#14201A]">{TERMS_END}</p>
                                </div>
                                {!readAll && (
                                    <div className="pointer-events-none absolute inset-x-px bottom-px h-14 rounded-b-2xl bg-gradient-to-t from-white to-transparent" />
                                )}
                            </div>

                            {/* Checkbox (locked until the buyer reaches the bottom) */}
                            <label
                                className={`mt-4 flex items-start gap-3 rounded-xl border p-4 transition ${
                                    readAll
                                        ? 'cursor-pointer border-[#BFE3CF] bg-[#E8F5EE]'
                                        : 'cursor-not-allowed border-[#E4E9E5] bg-[#F6F8F6] opacity-60'
                                }`}
                            >
                                <input
                                    type="checkbox"
                                    disabled={!readAll}
                                    className="mt-0.5 h-5 w-5 accent-[#0F5B3A]"
                                    checked={form.data.terms}
                                    onChange={(e) => form.setData('terms', e.target.checked)}
                                />
                                <span className="text-sm leading-relaxed">
                                    I have read and agree to the Terms and Conditions, and I acknowledge the{' '}
                                    <a href="/cookies" target="_blank" className="font-semibold text-[#0F5B3A] underline">Cookie</a> and{' '}
                                    <a href="/privacy" target="_blank" className="font-semibold text-[#0F5B3A] underline">Privacy</a> Policies.
                                </span>
                            </label>
                        </div>
                    )}

                    {/* Error messages */}
                    {(error || Object.values(form.errors)[0]) && (
                        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                            {error || Object.values(form.errors)[0]}
                        </p>
                    )}

                    {/* Buttons: Back + Continue (both have a button shape) */}
                    <div className="mt-8 flex gap-3">
                        {step > 1 && (
                            <button
                                type="button"
                                onClick={back}
                                className="rounded-xl border border-[#D5DDD8] bg-white px-6 py-4 text-base font-semibold text-[#14201A] transition hover:bg-[#F6F8F6]"
                            >
                                Back
                            </button>
                        )}

                        <button
                            type="submit"
                            disabled={form.processing || (step === 4 && !form.data.terms)}
                            className="flex-1 rounded-xl bg-[#0F5B3A] px-6 py-4 text-base font-semibold text-white transition hover:bg-[#0B4A2F] disabled:cursor-not-allowed disabled:bg-[#C4D3CA]"
                        >
                            {step === 4 ? 'Accept and continue' : 'Continue'}
                        </button>
                    </div>
                </form>
            </main>
        </div>,
        document.body,
    );
}