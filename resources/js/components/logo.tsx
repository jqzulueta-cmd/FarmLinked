/** FarmLinked brand mark: a sprout growing out of a chain link (farm + linked). */
export function LogoMark({ tone = 'dark', className = 'h-9 w-9' }: { tone?: 'light' | 'dark'; className?: string }) {
    // light = for dark backgrounds (lime tile), dark = for light backgrounds (green tile)
    const tile = tone === 'light' ? '#D4F34A' : '#0D3B2E';
    const ink = tone === 'light' ? '#0D3B2E' : '#D4F34A';

    return (
        <svg viewBox="0 0 48 48" className={className} role="img" aria-label="FarmLinked" xmlns="http://www.w3.org/2000/svg">
            <rect width="48" height="48" rx="13" fill={tile} />
            {/* stem */}
            <path d="M24 33V21" stroke={ink} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            {/* leaves */}
            <path d="M24 24C14.5 24 11.5 17.5 11.5 12.5 18.5 12.5 24 16.5 24 24Z" fill={ink} />
            <path d="M24 20.5C24 12.5 29.5 8 37 8 37 16 32.5 20.5 24 20.5Z" fill={ink} />
            {/* chain link at the root */}
            <rect x="14.5" y="31" width="19" height="8.5" rx="4.25" stroke={ink} strokeWidth="2.6" fill="none" />
        </svg>
    );
}

/** Mark + wordmark. tone="light" for dark backgrounds, tone="dark" for light ones. */
export default function Logo({ tone = 'dark', className = '', markOnly = false }: { tone?: 'light' | 'dark'; className?: string; markOnly?: boolean }) {
    const farm = tone === 'light' ? 'text-white' : 'text-[#0D3B2E]';
    const linked = tone === 'light' ? 'text-[#D4F34A]' : 'text-[#2F8F4E]';

    return (
        <span className={`inline-flex items-center gap-2.5 ${className}`}>
            <LogoMark tone={tone} />
            {!markOnly && (
                <span className={`text-[22px] leading-none font-extrabold tracking-tight ${farm}`}>
                    Farm<span className={linked}>Linked</span>
                </span>
            )}
        </span>
    );
}
