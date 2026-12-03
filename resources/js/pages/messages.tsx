import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const breadcrumbs = [{ title: 'Messages', href: '/messages' }];

type Msg = { id: number; from: 'me' | 'them'; text: string };
type Thread = { id: number; name: string; unread: number; messages: Msg[] };

export default function Messages({ threads, active, earlier }: { threads: Thread[]; active: number | null; earlier: number | null }) {
    const [text, setText] = useState('');
    const [busy, setBusy] = useState(false);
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
        if (!text.trim() || !current || busy) return;
        router.post('/messages', { to: current.id, body: text }, { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false), onSuccess: () => setText('') });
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
                    <div className="grid min-h-[420px] overflow-hidden fl-panel md:grid-cols-[260px_1fr] dark:bg-neutral-900">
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
                                {current.messages.map((m) => (
                                    <div key={m.id} className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm break-words ${m.from === 'me' ? 'self-end bg-[#0D3B2E] text-white' : 'self-start bg-neutral-100 text-neutral-900'}`}>
                                        {m.text}
                                    </div>
                                ))}
                                <div ref={end} />
                            </div>
                            <div className="flex gap-2 border-t p-3">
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
