import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import { ImagePlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const breadcrumbs = [{ title: 'Messages', href: '/messages' }];

type Msg = { id: number; from: 'me' | 'them'; text: string; photo: string | null };
type Thread = { id: number; name: string; unread: number; messages: Msg[] };

export default function Messages({ threads, active, earlier }: { threads: Thread[]; active: number | null; earlier: number | null }) {
    const [text, setText] = useState('');
    const [photo, setPhoto] = useState<File | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const picker = useRef<HTMLInputElement>(null);
    const end = useRef<HTMLDivElement>(null);
    const current = threads.find((t) => t.id === active) ?? threads[0];

    // braces matter: newer browsers return a Promise from scrollIntoView, and React would try to call it as a cleanup and crash
    // follows the newest message, so loading earlier ones does not jump to the bottom
    useEffect(() => {
        end.current?.scrollIntoView({ block: 'nearest' });
    }, [current?.messages.at(-1)?.id, current?.id]);

    const loadEarlier = () =>
        current && earlier && router.get('/messages', { with: current.id, earlier: earlier + 50 }, { only: ['threads', 'earlier'], preserveScroll: true, preserveState: true });


    const send = () => {
        if ((!text.trim() && !photo) || !current || busy) return;
        router.post('/messages', { to: current.id, body: text, ...(photo ? { photo } : {}) }, {
            forceFormData: Boolean(photo),
            preserveScroll: true,
            onStart: () => { setBusy(true); setError(null); },
            onFinish: () => setBusy(false),
            onSuccess: () => { setText(''); setPhoto(null); },
            onError: (e) => setError(e.photo ?? e.body ?? 'Could not send. Try again.'),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Messages" />
            <div className="flex w-full flex-col gap-4">
                <PageHeader title="Messages" subtitle="Talk to farmers and buyers about products and orders." />
                {!current ? (
                    <p className="fl-panel p-8 text-center text-sm text-muted-foreground">
                        No messages yet. Open a product and tap “Message farmer” to start a chat.
                    </p>
                ) : (
                    <div className="grid min-h-[420px] grid-rows-[auto_1fr] overflow-hidden fl-panel md:grid-cols-[260px_1fr] md:grid-rows-1 dark:bg-neutral-900">
                        <div className="flex gap-1 overflow-x-auto border-b md:block md:border-r md:border-b-0">
                            {threads.map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => router.get('/messages', { with: t.id }, { preserveScroll: true })}
                                    className={`flex w-full min-w-32 items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold ${current.id === t.id ? 'bg-[#22C55E] text-[#0D3B2E]' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'}`}
                                >
                                    <span className="truncate">{t.name}</span>
                                    {t.unread > 0 && <span className="rounded-full bg-red-600 px-2 text-xs text-white">{t.unread}</span>}
                                </button>
                            ))}
                        </div>
                        <div className="flex max-h-[70vh] flex-col">
                            <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-4">
                                {earlier !== null && (
                                    <button type="button" onClick={loadEarlier} className="fl-chip mx-auto shrink-0">
                                        Load earlier messages
                                    </button>
                                )}
                                {current.messages.length === 0 && <p className="m-auto text-sm text-muted-foreground">Say hello to {current.name}.</p>}
                                {/* a photo gets a narrow card with a thin frame; its caption wraps under it instead of widening the bubble */}
                                {current.messages.map((m) => (
                                    <div key={m.id} className={`shrink-0 rounded-2xl text-sm break-words ${m.photo ? 'w-80 max-w-[85%] p-1' : 'max-w-[75%] px-4 py-2'} ${m.from === 'me' ? 'self-end bg-[#0D3B2E] text-white' : 'self-start bg-neutral-100 text-neutral-900'}`}>
                                        {m.photo && (
                                            <a href={m.photo} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl bg-black/20">
                                                <img src={m.photo} alt="Photo in chat" loading="lazy" onLoad={() => end.current?.scrollIntoView({ block: 'nearest' })} className="max-h-72 w-full object-contain" />
                                            </a>
                                        )}
                                        {m.text && (m.photo ? <p className="px-3 py-2">{m.text}</p> : m.text)}
                                    </div>
                                ))}
                                <div ref={end} />
                            </div>
                            {(photo || error) && (
                                <div className="flex items-center gap-2 border-t px-3 pt-2 text-xs">
                                    {photo && (
                                        <span className="fl-chip !h-8">
                                            {photo.name}
                                            <button type="button" onClick={() => setPhoto(null)} aria-label="Remove photo">
                                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                            </button>
                                        </span>
                                    )}
                                    {error && <span role="alert" className="text-red-600">{error}</span>}
                                </div>
                            )}
                            <div className="flex gap-2 border-t p-3">
                                <input ref={picker} type="file" accept="image/*" className="hidden" onChange={(e) => { setPhoto(e.target.files?.[0] ?? null); e.target.value = ''; }} />
                                <button type="button" onClick={() => picker.current?.click()} aria-label="Attach a photo" title="Attach a photo" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border hover:bg-neutral-100 dark:hover:bg-neutral-800">
                                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <input
                                    value={text}
                                    maxLength={2000}
                                    onChange={(e) => setText(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && send()}
                                    placeholder="Type a message"
                                    aria-label="Message"
                                    className="min-w-0 flex-1 rounded-full border bg-transparent px-4 py-2 text-sm outline-none focus:border-[#0D3B2E]"
                                />
                                <button onClick={send} disabled={busy} className="rounded-full bg-[#22C55E] px-5 py-2 text-sm font-bold text-[#0D3B2E] disabled:opacity-50">
                                    Send
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
