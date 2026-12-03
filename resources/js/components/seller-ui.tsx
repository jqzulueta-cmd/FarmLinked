import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** The main action of a seller page header. */
export const primaryButton = 'inline-flex items-center gap-2 rounded-full bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-[#0D3B2E] hover:brightness-95';

/** One number with its label. `strong` marks the most important one on the page. */
export function StatCard({ label, value, hint, strong, href }: { label: string; value: ReactNode; hint?: string; strong?: boolean; href?: string }) {
    const className = `block min-w-0 rounded-2xl p-3 sm:p-4 ${strong ? 'bg-[#0D3B2E] text-white' : 'fl-panel'} ${href ? 'hover:brightness-95' : ''}`;
    const body = (
        <>
            <span className={`block text-xs ${strong ? 'text-white/70' : 'text-muted-foreground'}`}>{label}</span>
            <span className={`mt-1 block text-xl font-extrabold break-words sm:text-2xl ${strong ? 'text-[#22C55E]' : ''}`}>{value}</span>
            {hint && <span className={`block text-xs ${strong ? 'text-white/60' : 'text-muted-foreground'}`}>{hint}</span>}
        </>
    );
    return href ? (
        <Link href={href} className={className}>
            {body}
        </Link>
    ) : (
        <div className={className}>{body}</div>
    );
}

export function EmptyState({ icon: Icon, title, text, href, action }: { icon: LucideIcon; title: string; text: string; href?: string; action?: string }) {
    return (
        <div className="fl-panel flex flex-col items-center gap-3 p-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#22C55E] text-[#0D3B2E]">
                <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="font-bold">{title}</h2>
            <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
            {href && (
                <Link href={href} className={primaryButton}>
                    {action}
                </Link>
            )}
        </div>
    );
}
