import PageHeader from '@/components/page-header';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useInitials } from '@/hooks/use-initials';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import { ChevronLeft, ImagePlus, MapPin, Package, Search, SendHorizontal, Star, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const breadcrumbs = [{ title: 'Messages', href: '/messages' }];

type Msg = { id: number; from: 'me' | 'them'; text: string; photo: string | null };
type Thread = { id: number; name: string; avatar: string | null; last: string | null; at: string | null; unread: number; messages: Msg[] };
type Profile = { role: string; since: string | null; rating?: number | null; reviews?: number; top?: boolean; place?: string | null; products?: number };

const ROLE: Record<string, string> = { farmer: 'Farmer', courier: 'Courier', admin: 'FarmLinked admin', buyer: 'Buyer' };

function Face({ name, src, className = 'size-11' }: { name: string; src: string | null; className?: string }) {
    const initials = useInitials();
    return (
        <Avatar className={`${className} shrink-0`}>
            {src && <AvatarImage src={src} alt="" />}
            <AvatarFallback className="bg-[#DCFCE7] font-bold text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#4ADE80]">{initials(name)}</AvatarFallback>
        </Avatar>
    );
}

export default function Messages({ threads, active, earlier, profile }: { threads: Thread[]; active: number | null; earlier: number | null; profile: Profile | null }) {
    const { url } = usePage();
    const [text, setText] = useState('');
    const [photo, setPhoto] = useState<File | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [query, setQuery] = useState('');
    const [showProfile, setShowProfile] = useState(false);
    // phones show one pane at a time: the list, or the chat once one is picked (?with=)
    const [chatOpen, setChatOpen] = useState(() => new URLSearchParams(url.split('?')[1] ?? '').has('with'));
    const picker = useRef<HTMLInputElement>(null);
    const end = useRef<HTMLDivElement>(null);
    const current = threads.find((t) => t.id === active) ?? threads[0];
    const shown = threads.filter((t) => t.name.toLowerCase().includes(query.trim().toLowerCase()));
    const lastId = current?.messages.at(-1)?.id;

    // braces matter: newer browsers return a Promise from scrollIntoView, and React would try to call it as a cleanup and crash
    // follows the newest message, so loading earlier ones does not jump to the bottom
    useEffect(() => {
        end.current?.scrollIntoView({ block: 'nearest' });
    }, [lastId, current?.id, chatOpen]);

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
                <div className={chatOpen ? 'max-md:hidden' : ''}>
                    <PageHeader title="Messages" subtitle="Talk to farmers and buyers about products and orders." />
                </div>
                {!current ? (
                    <p className="fl-panel p-8 text-center text-sm text-muted-foreground">
                        No messages yet. Open a product and tap “Message farmer” to start a chat.
                    </p>
                ) : (
                    // phones: the list runs edge to edge (cancels the layout's px-4 / sm:px-6)
                    <div className="grid overflow-hidden fl-panel max-md:-mx-4 max-md:rounded-none max-md:border-x-0 max-md:shadow-none sm:max-md:-mx-6 md:h-[72vh] md:min-h-[460px] md:grid-cols-[300px_1fr] dark:bg-neutral-900">
                        {/* conversation list */}
                        <div className={`flex min-h-0 flex-col md:border-r ${chatOpen ? 'max-md:hidden' : ''}`}>
                            <label className="m-3 flex h-10 items-center gap-2 rounded-full bg-[#F3FCF4] px-4 text-sm text-muted-foreground dark:bg-neutral-800">
                                <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search conversations" className="min-w-0 flex-1 bg-transparent text-foreground outline-none" />
                            </label>
                            <ul className="min-h-0 flex-1 overflow-y-auto pb-2">
                                {shown.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">No one by that name.</li>}
                                {shown.map((t) => {
                                    const on = t.id === current.id;
                                    return (
                                        <li key={t.id}>
                                            <button
                                                type="button"
                                                onClick={() => (on ? setChatOpen(true) : router.get('/messages', { with: t.id }, { preserveScroll: true }))}
                                                aria-current={on ? 'true' : undefined}
                                                className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${on ? 'md:bg-[#DCFCE7] dark:md:bg-[#22C55E]/15' : ''} hover:bg-[#F3FCF4] dark:hover:bg-neutral-800`}
                                            >
                                                <Face name={t.name} src={t.avatar} />
                                                <span className="min-w-0 flex-1">
                                                    <span className="flex items-baseline justify-between gap-2">
                                                        <span className={`truncate text-sm ${t.unread ? 'font-extrabold' : 'font-semibold'}`}>{t.name}</span>
                                                        {t.at && <span className="shrink-0 text-xs text-muted-foreground">{t.at}</span>}
                                                    </span>
                                                    <span className="flex items-center justify-between gap-2">
                                                        <span className={`truncate text-xs ${t.unread ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>{t.last ?? 'New conversation'}</span>
                                                        {t.unread > 0 && <span className="shrink-0 rounded-full bg-[#22C55E] px-2 text-xs font-bold text-[#0D3B2E]">{t.unread}</span>}
                                                    </span>
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>

                        {/* open chat */}
                        {/* phones: the open chat takes the whole screen, over the app bar and bottom nav, like a messaging app */}
                        <div data-chat-open={chatOpen || undefined} className={`flex min-h-0 flex-col max-md:fixed max-md:inset-0 max-md:z-40 max-md:h-dvh max-md:bg-card ${chatOpen ? '' : 'max-md:hidden'}`}>
                            <div className="flex items-center gap-2 border-b px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 md:px-4 md:pt-2">
                                <button type="button" onClick={() => setChatOpen(false)} aria-label="Back to conversations" className="flex size-11 items-center justify-center rounded-full hover:bg-[#F3FCF4] md:hidden dark:hover:bg-neutral-800">
                                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                                </button>
                                <button type="button" onClick={() => setShowProfile(true)} disabled={!profile} className="flex min-w-0 items-center gap-3 rounded-full py-1 pr-3 text-left hover:bg-[#F3FCF4] dark:hover:bg-neutral-800">
                                    <Face name={current.name} src={current.avatar} className="size-10" />
                                    <span className="min-w-0">
                                        <span className="block truncate text-sm font-bold">{current.name}</span>
                                        {profile && <span className="block text-xs text-muted-foreground">{ROLE[profile.role] ?? 'Member'} · View profile</span>}
                                    </span>
                                </button>
                            </div>

                            <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain px-3 py-4 md:px-4">
                                {earlier !== null && (
                                    <button type="button" onClick={loadEarlier} className="fl-chip mx-auto shrink-0">
                                        Load earlier messages
                                    </button>
                                )}
                                {current.messages.length === 0 && <p className="m-auto text-sm text-muted-foreground">Say hello to {current.name}.</p>}
                                {current.messages.map((m, i) => {
                                    const mine = m.from === 'me';
                                    // their face shows once at the start of each run of their messages
                                    const face = !mine && current.messages[i - 1]?.from !== 'them';
                                    return (
                                        <div key={m.id} className={`flex shrink-0 items-end gap-2 ${mine ? 'justify-end' : ''} ${face && i > 0 ? 'mt-2' : ''}`}>
                                            {!mine && (face ? <Face name={current.name} src={current.avatar} className="size-7" /> : <span className="w-7 shrink-0" />)}
                                            {/* a photo gets a narrow card with a thin frame; its caption wraps under it instead of widening the bubble */}
                                            <div className={`rounded-2xl text-sm break-words ${m.photo ? 'w-72 max-w-[80%] p-1' : 'max-w-[75%] px-4 py-2'} ${mine ? 'rounded-br-md bg-[#0D3B2E] text-white' : 'rounded-bl-md bg-[#EDF6EF] text-[#0D3B2E] dark:bg-neutral-800 dark:text-white'}`}>
                                                {m.photo && (
                                                    <a href={m.photo} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl bg-black/20">
                                                        <img src={m.photo} alt="Photo in chat" loading="lazy" onLoad={() => end.current?.scrollIntoView({ block: 'nearest' })} className="max-h-72 w-full object-contain" />
                                                    </a>
                                                )}
                                                {m.text && (m.photo ? <p className="px-3 py-2">{m.text}</p> : m.text)}
                                            </div>
                                        </div>
                                    );
                                })}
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
                            <div className="flex items-center gap-2 border-t px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                                <input ref={picker} type="file" accept="image/*" className="hidden" onChange={(e) => { setPhoto(e.target.files?.[0] ?? null); e.target.value = ''; }} />
                                <button type="button" onClick={() => picker.current?.click()} aria-label="Attach a photo" title="Attach a photo" className="flex size-11 md:size-10 shrink-0 items-center justify-center rounded-full text-[#15803D] hover:bg-[#F3FCF4] dark:text-[#4ADE80] dark:hover:bg-neutral-800">
                                    <ImagePlus className="h-5 w-5" aria-hidden="true" />
                                </button>
                                <input
                                    value={text}
                                    maxLength={2000}
                                    onChange={(e) => setText(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && send()}
                                    placeholder="Type a message"
                                    aria-label="Message"
                                    className="h-11 min-w-0 flex-1 rounded-full bg-[#F3FCF4] px-4 text-base outline-none md:h-10 md:text-sm focus:ring-2 focus:ring-[#22C55E] dark:bg-neutral-800"
                                />
                                <button onClick={send} disabled={busy} aria-label="Send" title="Send" className="flex size-11 md:size-10 shrink-0 items-center justify-center rounded-full bg-[#22C55E] text-[#0D3B2E] disabled:opacity-50">
                                    <SendHorizontal className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {current && profile && (
                <Dialog open={showProfile} onOpenChange={setShowProfile}>
                    <DialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-3xl text-center sm:rounded-3xl">
                        <div className="flex flex-col items-center gap-3">
                            <Face name={current.name} src={current.avatar} className="size-20 text-2xl" />
                            <div>
                                <DialogTitle className="text-xl">{current.name}</DialogTitle>
                                <DialogDescription className="mt-1 flex items-center justify-center gap-2">
                                    {ROLE[profile.role] ?? 'Member'}
                                    {profile.top && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-neutral-900">Top seller</span>}
                                </DialogDescription>
                            </div>
                        </div>
                        {profile.rating !== undefined && (
                            <p className="flex items-center justify-center gap-1.5 text-sm">
                                <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                                {profile.rating !== null ? <><b>{profile.rating}</b> from {profile.reviews} {profile.reviews === 1 ? 'rating' : 'ratings'}</> : 'No ratings yet'}
                            </p>
                        )}
                        <ul className="space-y-2 rounded-2xl bg-[#F3FCF4] p-4 text-left text-sm dark:bg-neutral-800">
                            {profile.place && (
                                <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />{profile.place}</li>
                            )}
                            {profile.products !== undefined && (
                                <li className="flex gap-2"><Package className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />{profile.products} {profile.products === 1 ? 'product' : 'products'} on sale</li>
                            )}
                            {profile.since && <li className="text-muted-foreground">On FarmLinked since {profile.since}</li>}
                        </ul>
                    </DialogContent>
                </Dialog>
            )}
        </AppLayout>
    );
}
