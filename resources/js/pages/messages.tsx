import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { useState } from 'react';

const breadcrumbs = [{ title: 'Messages', href: '/messages' }];

type Msg = { from: 'me' | 'them'; text: string };
type Thread = { id: number; name: string; messages: Msg[] };

const initial: Thread[] = [];

export default function Messages() {
    const [threads, setThreads] = useState(initial);
    const [active, setActive] = useState<number | null>(null);
    const [text, setText] = useState('');
    const current = threads.find((t) => t.id === (active ?? threads[0]?.id));

    const send = () => {
        if (!text.trim() || !current) return;
        setThreads((all) => all.map((t) => (t.id === current.id ? { ...t, messages: [...t.messages, { from: 'me', text }] } : t)));
        setText('');
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Messages" />
            <div className="flex flex-col gap-4 p-4">
                <PageHeader title="Messages" subtitle="Talk to farmers about your orders." />
                {!current ? (
                    <p className="rounded-2xl border p-8 text-center text-sm text-muted-foreground">No messages yet.</p>
                ) : (
                    <div className="grid min-h-[420px] overflow-hidden rounded-2xl border md:grid-cols-[260px_1fr]">
                        <div className="border-b md:border-r md:border-b-0">
                            {threads.map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => setActive(t.id)}
                                    className={`block w-full px-4 py-3 text-left text-sm font-semibold ${current.id === t.id ? 'bg-[#E5FB6E] text-[#004839]' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'}`}
                                >
                                    {t.name}
                                </button>
                            ))}
                        </div>
                        <div className="flex flex-col">
                            <div className="flex flex-1 flex-col gap-2 p-4">
                                {current.messages.map((m, i) => (
                                    <div key={i} className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${m.from === 'me' ? 'self-end bg-[#004839] text-white' : 'self-start bg-neutral-100 text-neutral-900'}`}>
                                        {m.text}
                                    </div>
                                ))}
                            </div>
                            <div className="flex gap-2 border-t p-3">
                                <input
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && send()}
                                    placeholder="Type a message"
                                    className="flex-1 rounded-full border px-4 py-2 text-sm outline-none focus:border-[#004839]"
                                />
                                <button onClick={send} className="rounded-full bg-[#004839] px-5 py-2 text-sm font-semibold text-white">Send</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}