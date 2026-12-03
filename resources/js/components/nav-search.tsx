import { unitLabel } from '@/lib/units';
import { type SharedData } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { Clock, MapPin, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type Results = {
    products: { id: number; name: string; farmer: string | null; price: number; unit: string; photo: string | null }[];
    farmers: { id: number; name: string; place: string | null }[];
};

const MAX_RECENT = 5;

/** The one search box of the buyer pages: recent searches, live suggestions, Enter shows everything on Home. */
export default function NavSearch() {
    const { auth } = usePage<SharedData>().props;
    const url = usePage().url;
    const searched = url.startsWith('/dashboard') ? (new URLSearchParams(url.split('?')[1]).get('q') ?? '') : '';
    const storeKey = `fl_recent_searches_${auth.user.id}`;

    const [text, setText] = useState(searched);
    const [open, setOpen] = useState(false);
    const [phoneOpen, setPhoneOpen] = useState(false); // below xl the box hides behind an icon
    const [results, setResults] = useState<{ for: string; data: Results } | null>(null);
    const [failed, setFailed] = useState(false);
    const [active, setActive] = useState(-1);
    const [recent, setRecent] = useState<string[]>(() => {
        try {
            const saved = JSON.parse(localStorage.getItem(storeKey) ?? '[]');
            return Array.isArray(saved) ? saved.filter((s) => typeof s === 'string').slice(0, MAX_RECENT) : [];
        } catch {
            return [];
        }
    });
    const box = useRef<HTMLDivElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const q = text.trim();

    useEffect(() => setText(searched), [searched]);
    useEffect(() => {
        if (phoneOpen) input.current?.focus();
    }, [phoneOpen]);

    // ask the server a moment after typing stops; an older request is cancelled
    useEffect(() => {
        setActive(-1);
        setFailed(false);
        if (!open || q === '') return;
        const stop = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`/search/suggest?q=${encodeURIComponent(q)}`, {
                    signal: stop.signal,
                    headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                });
                if (!res.ok) throw new Error(String(res.status));
                setResults({ for: q, data: await res.json() });
            } catch {
                if (!stop.signal.aborted) setFailed(true);
            }
        }, 250);
        return () => {
            clearTimeout(timer);
            stop.abort();
        };
    }, [q, open]);

    useEffect(() => {
        const outside = (e: PointerEvent) => {
            if (!box.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('pointerdown', outside);
        return () => document.removeEventListener('pointerdown', outside);
    }, []);

    const save = (list: string[]) => {
        setRecent(list);
        try {
            localStorage.setItem(storeKey, JSON.stringify(list));
        } catch {
            // private mode or full storage: the list just lasts until the page changes
        }
    };
    const remember = (term: string) => term && save([term, ...recent.filter((r) => r.toLowerCase() !== term.toLowerCase())].slice(0, MAX_RECENT));

    const visit = (href: string, term: string) => {
        remember(term);
        setOpen(false);
        setPhoneOpen(false);
        router.get(href);
    };
    const searchAll = (term: string) => {
        setText(term);
        visit(term ? `/dashboard?q=${encodeURIComponent(term)}` : '/dashboard', term);
    };

    const data = q !== '' && results?.for === q ? results.data : null;
    // everything that can be picked with the arrow keys, in the order shown
    const options = q === ''
        ? recent.map((r) => ({ id: `recent-${r}`, run: () => searchAll(r) }))
        : [
              ...(data?.products ?? []).map((p) => ({ id: `product-${p.id}`, run: () => visit(`/products/${p.id}`, q) })),
              ...(data?.farmers ?? []).map((f) => ({ id: `farmer-${f.id}`, run: () => visit(`/dashboard?q=${encodeURIComponent(f.name)}`, q) })),
              ...(data ? [{ id: 'all', run: () => searchAll(q) }] : []),
          ];

    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Escape') {
            if (open) setOpen(false);
            else setPhoneOpen(false);
        } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && options.length) {
            e.preventDefault();
            setOpen(true);
            setActive((i) => (e.key === 'ArrowDown' ? (i + 1) % options.length : (i <= 0 ? options.length : i) - 1));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (open && options[active]) options[active].run();
            else searchAll(q);
        }
    };

    const option = (id: string) => {
        const index = options.findIndex((o) => o.id === id);
        return {
            id: `search-${index}`,
            role: 'option' as const,
            'aria-selected': index === active,
            onMouseEnter: () => setActive(index),
            onClick: () => options[index].run(),
            className: `flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left ${index === active ? 'bg-[#E7F4E9] dark:bg-white/10' : ''}`,
        };
    };
    const heading = 'px-3 pt-2 pb-1 text-xs font-bold tracking-wide text-muted-foreground uppercase';
    const showPanel = open && (q !== '' || recent.length > 0);

    return (
        <div
            ref={box}
            onBlur={(e) => {
                if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); // tabbed away
            }}
            className="ml-auto xl:min-w-0 xl:max-w-xs xl:flex-1"
        >
            <button
                type="button"
                aria-label="Search"
                aria-expanded={phoneOpen}
                onClick={() => setPhoneOpen((v) => !v)}
                className="flex rounded-full bg-[#F0FDF4] text-[#15803D] ring-1 ring-[#22C55E]/20 px-3 py-3 hover:bg-[#DCFCE7] xl:hidden dark:bg-[#22C55E]/10 dark:text-[#4ADE80] dark:hover:bg-[#22C55E]/20"
            >
                <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className={`${phoneOpen ? 'absolute inset-x-0 top-16 z-40 border-b bg-white p-3 shadow-lg dark:bg-neutral-900' : 'hidden'} xl:static xl:block xl:border-0 xl:bg-transparent xl:p-0 xl:shadow-none`}>
                <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <input
                        ref={input}
                        type="text"
                        role="combobox"
                        aria-label="Search produce or farmers"
                        aria-expanded={showPanel}
                        aria-controls="search-panel"
                        aria-autocomplete="list"
                        aria-activedescendant={showPanel && active >= 0 ? `search-${active}` : undefined}
                        autoComplete="off"
                        maxLength={60}
                        value={text}
                        placeholder="Search produce or farmers"
                        onFocus={() => setOpen(true)}
                        onClick={() => setOpen(true)}
                        onChange={(e) => {
                            setText(e.target.value);
                            setOpen(true);
                        }}
                        onKeyDown={onKeyDown}
                        className="fl-input !h-10 !rounded-full !pr-9 !pl-10"
                    />
                    {text !== '' && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => {
                                setText('');
                                input.current?.focus();
                                if (searched) router.get('/dashboard');
                            }}
                            className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full hover:bg-[#E7F4E9] dark:hover:bg-white/10"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                    )}

                    {showPanel && (
                        <div className="fl-panel absolute top-12 right-0 z-40 max-h-[70vh] w-full min-w-0 overflow-y-auto p-2 !shadow-xl xl:w-96">
                            {q === '' && (
                                <div className="flex items-center justify-between">
                                    <p className={heading}>Recent searches</p>
                                    <button type="button" onClick={() => save([])} className="px-3 text-xs font-bold hover:underline">
                                        Clear
                                    </button>
                                </div>
                            )}
                            <div id="search-panel" role="listbox" aria-label="Suggestions">
                                {q === '' &&
                                    recent.map((r) => (
                                        <div key={r} {...option(`recent-${r}`)}>
                                            <Clock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                                            <span className="truncate text-sm">{r}</span>
                                        </div>
                                    ))}

                                {!!data?.products.length && <p className={heading}>Products</p>}
                                {data?.products.map((p) => (
                                    <div key={p.id} {...option(`product-${p.id}`)}>
                                        <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#E6EFE1] dark:bg-neutral-800">
                                            {p.photo && <img src={p.photo} alt="" className="h-full w-full object-cover" />}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-bold">{p.name}</span>
                                            <span className="block truncate text-xs text-muted-foreground">{p.farmer}</span>
                                        </span>
                                        <span className="shrink-0 text-sm font-bold">
                                            ₱{p.price.toLocaleString()}
                                            <span className="text-xs font-normal text-muted-foreground"> / {unitLabel(p.unit)}</span>
                                        </span>
                                    </div>
                                ))}

                                {!!data?.farmers.length && <p className={heading}>Farmers</p>}
                                {data?.farmers.map((f) => (
                                    <div key={f.id} {...option(`farmer-${f.id}`)}>
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#22C55E] text-sm font-bold text-[#0D3B2E]">
                                            {f.name.charAt(0).toUpperCase()}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-bold">{f.name}</span>
                                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                                                <span className="truncate">{f.place || 'Location not shared'}</span>
                                            </span>
                                        </span>
                                    </div>
                                ))}

                                {data && (
                                    <div {...option('all')}>
                                        <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        <span className="truncate text-sm font-bold">See all results for “{q}”</span>
                                    </div>
                                )}
                            </div>
                            {q !== '' && (
                                <p role="status" className="px-3 py-2 text-sm text-muted-foreground empty:hidden">
                                    {failed
                                        ? 'Search is unavailable right now. Please try again.'
                                        : !data
                                          ? 'Searching…'
                                          : !data.products.length && !data.farmers.length
                                            ? 'No results.'
                                            : ''}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
