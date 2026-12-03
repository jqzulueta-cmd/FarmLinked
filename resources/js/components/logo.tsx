import { useId } from 'react';

/** FarmLinked brand mark: two leaves sprouting from striped fields, wrapped in a link swoosh. Same green on light and dark backgrounds. */
export function LogoMark({ className = 'h-9 w-11' }: { className?: string }) {
    const id = useId().replace(/:/g, '');
    const fill = `url(#${id}g)`;

    return (
        <svg viewBox="0 0 64 52" className={className} role="img" aria-label="FarmLinked" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id={`${id}g`} x1="0" y1="0" x2="0.6" y2="1">
                    <stop offset="0" stopColor="#86EFAC" />
                    <stop offset="0.45" stopColor="#22C55E" />
                    <stop offset="1" stopColor="#15803D" />
                </linearGradient>
                {/* veins and furrows are cut out, so the mark stays see-through on any background */}
                <mask id={`${id}m`}>
                    <rect width="64" height="52" fill="#fff" />
                    <g fill="none" stroke="#000" strokeLinecap="round">
                        <path d="M28.5 28.5C24 24.5 19.5 20.5 15.5 17" strokeWidth="1.3" />
                        <path d="M32.5 27.5C35 20 39 13.5 44 8.5" strokeWidth="1.3" />
                        <path d="M14 36.5C26 31.5 40 30.5 55 32.5" strokeWidth="2.2" />
                        <path d="M18.5 42.5C29 37.5 41 36.5 52.5 37.5" strokeWidth="2.2" />
                    </g>
                </mask>
            </defs>
            <g mask={`url(#${id}m)`} fill={fill}>
                {/* leaves */}
                <path d="M30.5 30C21.5 30 13 24 11.5 13.5 21.5 13.5 29.5 19.5 30.5 30Z" />
                <path d="M31.5 29.5C30.5 17.5 37 7.5 48.5 3.5 48.5 16.5 42 26.5 31.5 29.5Z" />
                {/* fields */}
                <path d="M12.5 33C25 27 42 26.5 56 31.5 50 42.5 38 49.5 26 48.5 19.5 46 15 40 12.5 33Z" />
            </g>
            {/* link swoosh: a node on the left, an orbit on the right */}
            <g fill="none" stroke={fill} strokeLinecap="round" strokeWidth="2.2">
                <circle cx="7.5" cy="20.5" r="2.6" />
                <path d="M7 23.5C3.5 29.5 4.5 36.5 13.5 37.5" />
                <path d="M47 15.5C55.5 14.5 57 20.5 50.5 25 47 27.5 42.5 29 38 30" />
            </g>
        </svg>
    );
}

/** Mark + wordmark. tone="light" for dark backgrounds, tone="dark" for light ones. */
export default function Logo({ tone = 'dark', className = '', markOnly = false }: { tone?: 'light' | 'dark'; className?: string; markOnly?: boolean }) {
    const farm = tone === 'light' ? 'text-white' : 'text-[#0D3B2E]';
    const linked = tone === 'light' ? 'text-[#22C55E]' : 'text-[#16A34A] dark:text-[#22C55E]';

    return (
        <span className={`inline-flex items-center gap-2 ${className}`}>
            <LogoMark />
            {!markOnly && (
                <span className={`text-[22px] leading-none font-extrabold tracking-tight ${farm}`}>
                    Farm<span className={linked}>Linked</span>
                </span>
            )}
        </span>
    );
}
