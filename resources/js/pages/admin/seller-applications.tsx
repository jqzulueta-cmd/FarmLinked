import { confirmAsk } from '@/lib/ask';
import { Page } from '@/components/admin-ui';
import { Head, router } from '@inertiajs/react';
import { useRef, useState } from 'react';


type Application = {
    id: number;
    status: 'pending' | 'approved' | 'rejected';
    full_name: string;
    email: string | null;
    phone: string;
    farm_name: string;
    farm_address: string;
    crops: string;
    farm_size: string | null;
    id_type: string;
    has_farm_photo: boolean;
    admin_note: string | null;
    submitted: string;
};

const tabs = ['pending', 'approved', 'rejected'] as const;

const badge: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
};

function Row({ label, value }: { label: string; value: string | null }) {
    return (
        <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-sm font-semibold">{value || '—'}</p>
        </div>
    );
}

/** Preview of a private upload (admins only). Tap to enlarge. */
function Photo({ label, src, owner }: { label: string; src: string | null; owner: string }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [failed, setFailed] = useState(false);
    const box = 'flex h-40 w-full items-center justify-center rounded-xl border bg-[#F3FCF4] p-3 text-center text-xs text-muted-foreground dark:bg-neutral-800';

    return (
        <figure className="space-y-1">
            <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
            {!src ? (
                <div className={box}>No {label.toLowerCase()} uploaded</div>
            ) : failed ? (
                <div className={box}>Photo could not be loaded</div>
            ) : (
                <>
                    <button type="button" onClick={() => dialog.current?.showModal()} aria-label={`Enlarge ${label.toLowerCase()} of ${owner}`} className={`${box} cursor-zoom-in overflow-hidden !p-0 hover:border-[#0D3B2E]`}>
                        <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-contain" />
                    </button>
                    {/* tapping the dark area around the photo also closes it */}
                    <dialog ref={dialog} onClick={(e) => e.target === dialog.current && dialog.current?.close()} aria-label={`${label} of ${owner}`} className="m-auto max-w-[min(92vw,56rem)] rounded-2xl bg-white p-0 backdrop:bg-black/70 dark:bg-neutral-900">
                        <div className="space-y-3 p-4">
                            <div className="flex items-center justify-between gap-4">
                                <p className="text-sm font-semibold">{label} · {owner}</p>
                                <button type="button" onClick={() => dialog.current?.close()} className="h-11 rounded-full bg-[#0D3B2E] px-5 text-sm font-bold text-white">Close</button>
                            </div>
                            <img src={src} alt={`${label} of ${owner}`} loading="lazy" className="mx-auto max-h-[75vh] max-w-full object-contain" />
                        </div>
                    </dialog>
                </>
            )}
        </figure>
    );
}

function Card({ a }: { a: Application }) {
    const [rejecting, setRejecting] = useState(false);
    const [note, setNote] = useState('');
    const base = `/admin/seller-applications/${a.id}`;

    const approve = async () => {
        if (await confirmAsk({ title: `Approve ${a.full_name} as a seller?`, action: 'Approve' })) router.post(`${base}/approve`, {}, { preserveScroll: true });
    };
    const reject = () => {
        if (!note.trim()) return;
        router.post(`${base}/reject`, { admin_note: note }, { preserveScroll: true, onSuccess: () => setRejecting(false) });
    };

    return (
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <p className="text-lg font-bold text-[#0D3B2E] dark:text-white">{a.full_name}</p>
                    <p className="text-xs text-muted-foreground">{a.email} · Submitted {a.submitted}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${badge[a.status]}`}>{a.status}</span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Row label="Farm name" value={a.farm_name} />
                <Row label="Farm address" value={a.farm_address} />
                <Row label="Sells" value={a.crops} />
                <Row label="Farm size" value={a.farm_size} />
                <Row label="Phone" value={a.phone} />
                <Row label="ID type" value={a.id_type} />
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
                <Photo label="ID photo" src={`${base}/file/id`} owner={a.full_name} />
                <Photo label="Farm photo" src={a.has_farm_photo ? `${base}/file/farm` : null} owner={a.full_name} />
            </div>

            {a.status === 'rejected' && a.admin_note && <p className="mt-3 text-sm text-red-700">Reason: {a.admin_note}</p>}

            {a.status === 'pending' && (
                <div className="mt-4 border-t pt-4">
                    {rejecting ? (
                        <div className="flex flex-col gap-2">
                            <textarea
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                rows={2}
                                placeholder="Tell the applicant why (required)"
                                className="rounded-xl border px-3 py-2 text-sm"
                            />
                            <div className="flex gap-2">
                                <button onClick={reject} className="rounded-full bg-red-600 px-5 py-2 text-sm font-bold text-white">Confirm reject</button>
                                <button onClick={() => setRejecting(false)} className="rounded-full border px-5 py-2 text-sm font-semibold">Cancel</button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex gap-2">
                            <button onClick={approve} className="rounded-full bg-[#0D3B2E] px-5 py-2 text-sm font-bold text-white">Approve</button>
                            <button onClick={() => setRejecting(true)} className="rounded-full border px-5 py-2 text-sm font-semibold text-red-600">Reject</button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default function SellerApplications({ applications }: { applications: Application[] }) {
    const [tab, setTab] = useState<(typeof tabs)[number]>('pending');
    const list = applications.filter((a) => a.status === tab);

    return (
        <>
            <Head title="Seller Requests" />
            <Page title="Seller Requests" subtitle={`Review the requirements people sent to become sellers.`}>

                <div className="flex gap-2">
                    {tabs.map((t) => (
                        <button
                            key={t}
                            onClick={() => setTab(t)}
                            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${tab === t ? 'bg-[#D4F34A] text-[#0D3B2E]' : 'border'}`}
                        >
                            {t} ({applications.filter((a) => a.status === t).length})
                        </button>
                    ))}
                </div>

                {list.length === 0 && <p className="rounded-2xl border bg-white p-8 text-center text-sm text-muted-foreground">No {tab} applications.</p>}
                {list.map((a) => <Card key={a.id} a={a} />)}
            </Page>
        </>
    );
}