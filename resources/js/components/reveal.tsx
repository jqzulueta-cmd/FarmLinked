import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

type From = 'up' | 'left' | 'right' | 'scale';

const hidden: Record<From, string> = { up: 'translate-y-6', left: '-translate-x-8', right: 'translate-x-8', scale: 'scale-90' };

type Watched = { el: HTMLElement; show: () => void };
const watched = new Set<Watched>();
let listening = false;
let timer = 0;

// One shared scroll check for every Reveal (works even where IntersectionObserver callbacks are throttled, e.g. background tabs).
const check = () => {
    timer = 0;
    const limit = window.innerHeight * 0.94;
    watched.forEach((w) => {
        const r = w.el.getBoundingClientRect();
        if (r.height > 0 && r.top < limit) { // height 0 = not laid out / hidden yet, check again on the next scroll
            w.show();
            watched.delete(w);
        }
    });
};
const schedule = () => {
    if (!timer) timer = window.setTimeout(check, 16);
};

/**
 * Fades and slides its content in once when it scrolls into view. Only opacity and transform change (cheap to animate).
 * Reduced-motion users see everything at once: see the prefers-reduced-motion rule for [data-reveal] in app.css.
 */
/** True once the element has scrolled into view (and stays true). Attach the returned ref to the element. */
export function useReveal<T extends HTMLElement = HTMLDivElement>() {
    const ref = useRef<T>(null);
    const [shown, setShown] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const w: Watched = { el, show: () => setShown(true) };
        watched.add(w);
        if (!listening) {
            listening = true;
            window.addEventListener('scroll', schedule, { passive: true });
            window.addEventListener('resize', schedule);
        }
        schedule();

        return () => {
            watched.delete(w);
        };
    }, []);

    return { ref, shown };
}

export function Reveal({ children, className = '', delay = 0, from = 'up', style }: { children: ReactNode; className?: string; delay?: number; from?: From; style?: CSSProperties }) {
    const { ref, shown } = useReveal();

    return (
        <div
            ref={ref}
            data-reveal
            className={`${className} transition-[opacity,transform] duration-700 ease-out ${shown ? 'translate-x-0 translate-y-0 scale-100 opacity-100' : `opacity-0 ${hidden[from]}`}`}
            style={{ ...style, transitionDelay: shown ? `${delay}ms` : '0ms' }}
        >
            {children}
        </div>
    );
}

/** A vertical line that fills as you scroll through its parent (the "How it works" timeline). Put it inside a `relative` parent. */
export function ScrollLine({ className = '' }: { className?: string }) {
    const fill = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const bar = fill.current;
        const parent = bar?.parentElement?.parentElement;
        if (!bar || !parent) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            bar.style.transform = 'scaleY(1)';
            return;
        }

        let timer = 0;
        const update = () => {
            timer = 0;
            const r = parent.getBoundingClientRect();
            const p = Math.min(1, Math.max(0, (window.innerHeight * 0.65 - r.top) / r.height));
            bar.style.transform = `scaleY(${p})`;
        };
        const onScroll = () => {
            if (!timer) timer = window.setTimeout(update, 16);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);

        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (timer) clearTimeout(timer);
        };
    }, []);

    return (
        <div className={`pointer-events-none absolute w-px bg-[#0D3B2E]/15 ${className}`} aria-hidden="true">
            <div ref={fill} className="h-full w-full origin-top bg-[#0D3B2E]" style={{ transform: 'scaleY(0)' }} />
        </div>
    );
}

/** A progress bar that grows from 0 to `pct` when it scrolls into view. */
export function GrowBar({ pct, className = '', fill = 'bg-[#22C55E]', track = 'bg-[#E7F0E9]' }: { pct: number; className?: string; fill?: string; track?: string }) {
    const { ref, shown } = useReveal();

    return (
        <div ref={ref} data-reveal-bar className={`h-2 overflow-hidden rounded-full ${track} ${className}`}>
            <div className={`h-full origin-left rounded-full ${fill} transition-transform duration-1000 ease-out`} style={{ width: `${pct}%`, transform: shown ? 'scaleX(1)' : 'scaleX(0)' }} />
        </div>
    );
}
