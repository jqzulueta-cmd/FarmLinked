import { Head, router } from '@inertiajs/react';
import { CreditCard, FlaskConical, Landmark, Loader2, ShieldCheck, Wallet } from 'lucide-react';
import { useState } from 'react';

type Props = {
    orders: { id: number; number: string; total: number }[];
    total: number;
    channel: 'gcash' | 'maya' | 'card' | 'bank';
    merchant: string;
    justPlaced: boolean;
};

// what the buyer "pays with"; test accounts only, nothing is typed in
const METHODS = {
    gcash: { title: 'GCash', icon: Wallet, account: 'Test wallet 0917 ••• 0000' },
    maya: { title: 'Maya', icon: Wallet, account: 'Test wallet 0918 ••• 0000' },
    card: { title: 'Credit / debit card', icon: CreditCard, account: 'Test card •••• •••• •••• 4242' },
    bank: { title: 'Bank transfer', icon: Landmark, account: 'Test bank account •••• 0000' },
} as const;

const peso = (n: number) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* FarmLinked Pay (SANDBOX): looks and behaves like a hosted payment page; no real money moves. */
export default function SandboxPay({ orders, total, channel, merchant, justPlaced }: Props) {
    const [busy, setBusy] = useState<null | 'paid' | 'failed' | 'cancelled'>(null);
    const [reference, setReference] = useState('');
    const method = METHODS[channel];
    const Icon = method.icon;
    const qr = channel !== 'card'; // GCash, Maya and bank pay by QR Ph scan, then the buyer enters the reference number
    const refOk = /^\d{13}$/.test(reference);

    const finish = (result: 'paid' | 'failed' | 'cancelled') => {
        setBusy(result);
        // a short wait, like a real gateway talking to the bank
        setTimeout(
            () => router.post('/pay/sandbox', { orders: orders.map((o) => o.id), channel, result, placed: justPlaced, reference: qr && result === 'paid' ? reference : null }, { onError: () => setBusy(null) }),
            result === 'cancelled' ? 0 : 1200,
        );
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#EEF2F0] p-4 text-[#151D19] dark:bg-neutral-950 dark:text-white">
            <Head title="FarmLinked Pay (Sandbox)" />
            <div className="w-full max-w-md space-y-3">
                <p role="note" className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200">
                    <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    SANDBOX: no real money moves. This page never asks for real card, wallet or bank details.
                </p>

                <main className="overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-neutral-900">
                    <header className="flex items-center justify-between bg-[#0D3B2E] px-5 py-4 text-white">
                        <span className="text-lg font-extrabold tracking-tight">
                            FarmLinked <span className="text-[#22C55E]">Pay</span>
                        </span>
                        <span className="rounded-full bg-[#22C55E] px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-[#0D3B2E] uppercase">Sandbox</span>
                    </header>

                    <div className="space-y-5 p-5">
                        <div>
                            <p className="text-xs text-[#5A6B62] dark:text-white/60">Paying {merchant}</p>
                            <p className="text-3xl font-extrabold">{peso(total)}</p>
                            <ul className="mt-2 space-y-0.5 text-sm text-[#5A6B62] dark:text-white/70">
                                {orders.map((o) => (
                                    <li key={o.id} className="flex justify-between">
                                        <span>Order {o.number}</span>
                                        <span>{peso(o.total)}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="flex items-center gap-3 rounded-xl border border-black/10 p-3 dark:border-white/10">
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E7F4E9] text-[#0D3B2E] dark:bg-white/10 dark:text-[#22C55E]">
                                <Icon className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                                <p className="font-semibold">{method.title}</p>
                                <p className="text-xs text-[#5A6B62] dark:text-white/60">{method.account}</p>
                            </div>
                        </div>

                        {qr && (
                            <div className="space-y-3 rounded-xl border border-black/10 p-4 text-center dark:border-white/10">
                                <p className="text-sm font-semibold">Scan with your {channel === 'bank' ? 'banking' : method.title} app</p>
                                <img src="/images/demo-pay-qr.svg" alt="Demo payment QR code (not a real payment code)" className="mx-auto h-44 w-44 rounded-lg bg-white p-2" />
                                <p className="text-xs text-[#5A6B62] dark:text-white/60">Demo QR: scanning it moves no money.</p>
                                <div className="space-y-1.5 text-left">
                                    <label htmlFor="ref" className="text-xs font-semibold tracking-wide text-[#5A6B62] uppercase dark:text-white/60">
                                        {channel === 'bank' ? 'Bank' : method.title} reference no.
                                    </label>
                                    <input id="ref" inputMode="numeric" autoComplete="off" maxLength={13} placeholder="13 digits, e.g. 1234567890123"
                                        value={reference} onChange={(e) => setReference(e.target.value.replace(/\D/g, ''))}
                                        className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm tracking-wider dark:border-white/15" />
                                    <button type="button" disabled={busy !== null}
                                        onClick={() => setReference(Array.from({ length: 13 }, (_, i) => (i ? 0 : 1) + Math.floor(Math.random() * (i ? 10 : 9))).join(''))}
                                        className="text-xs font-semibold text-[#0D3B2E] underline underline-offset-2 dark:text-[#22C55E]">
                                        Use a demo reference number
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <button type="button" onClick={() => finish('paid')} disabled={busy !== null || (qr && !refOk)}
                                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0D3B2E] py-3 text-sm font-bold text-[#22C55E] transition hover:bg-[#1B4E3E] disabled:opacity-60">
                                {busy === 'paid' ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Processing payment...</> : <>Pay {peso(total)}</>}
                            </button>
                            <button type="button" onClick={() => finish('failed')} disabled={busy !== null}
                                className="flex w-full items-center justify-center gap-2 rounded-full border border-red-600/40 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60 dark:hover:bg-red-500/10">
                                {busy === 'failed' ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Processing...</> : 'Simulate a failed payment'}
                            </button>
                            <button type="button" onClick={() => finish('cancelled')} disabled={busy !== null}
                                className="w-full py-2 text-sm font-semibold text-[#5A6B62] underline-offset-2 hover:underline disabled:opacity-60 dark:text-white/60">
                                Cancel and go back
                            </button>
                        </div>
                    </div>

                    <footer className="flex items-center justify-center gap-1.5 border-t border-black/5 px-5 py-3 text-[11px] text-[#5A6B62] dark:border-white/10 dark:text-white/50">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Test gateway for demos. A real gateway (e.g. PayMongo) would take this page&apos;s place.
                    </footer>
                </main>
            </div>
        </div>
    );
}
