import { Head, Link } from '@inertiajs/react';
import Logo, { LogoMark } from '@/components/logo';
import AppearanceToggleDropdown from '@/components/appearance-dropdown';
import { ArrowLeft } from 'lucide-react';
import { type CSSProperties, type PropsWithChildren } from 'react';

const BRAND = 'FarmLinked';
const MONO = "'DM Mono', ui-monospace, monospace";
// phone top buttons: white chips on light, glassy on dark
const ROUND = 'bg-white text-[#0D3B2E] shadow-sm ring-1 ring-black/5 hover:bg-[#DCFCE7] dark:bg-white/5 dark:text-white dark:shadow-none dark:ring-white/10 dark:hover:bg-white/10';

/* Re-maps the shadcn color tokens inside this layout only, so every
   Input, Button, Checkbox and Label on the auth pages picks up the
   FarmLinked palette without editing each page. */
const theme = {
    '--background': '#FFFFFF',
    '--foreground': '#111111',
    '--card': '#FFFFFF',
    '--card-foreground': '#111111',
    '--primary': '#0D3B2E',
    '--primary-foreground': '#22C55E',
    '--secondary': '#F6F6F4',
    '--secondary-foreground': '#111111',
    '--muted': '#F6F6F4',
    '--muted-foreground': '#5F6B5C',
    '--border': 'rgba(17,17,17,0.12)',
    '--input': 'rgba(17,17,17,0.12)',
    '--ring': '#0D3B2E',
    '--color-background': '#FFFFFF',
    '--color-foreground': '#111111',
    '--color-primary': '#0D3B2E',
    '--color-primary-foreground': '#22C55E',
    '--color-secondary': '#F6F6F4',
    '--color-secondary-foreground': '#111111',
    '--color-muted': '#F6F6F4',
    '--color-muted-foreground': '#5F6B5C',
    '--color-border': 'rgba(17,17,17,0.12)',
    '--color-input': 'rgba(17,17,17,0.12)',
    '--color-ring': '#0D3B2E',
    fontFamily: "'Figtree', system-ui, sans-serif",
    // auth pages are always light: body text inherits the dark theme's near-white otherwise (labels vanished on white)
    color: '#111111',
    colorScheme: 'light',
} as CSSProperties;

export default function AuthLayout({ title, description, children }: PropsWithChildren<{ title?: string; description?: string }>) {
    return (
        <>
            <Head>
                <link rel="preconnect" href="https://fonts.bunny.net" />
                <link href="https://fonts.bunny.net/css?family=figtree:400,500,600,700|dm-mono:400,500" rel="stylesheet" />
                <style>{`
                    .fl-auth label {
                        font-family: 'DM Mono', ui-monospace, monospace;
                        font-size: 11px;
                        font-weight: 500;
                        letter-spacing: 0.12em;
                        text-transform: uppercase;
                    }
                    .fl-auth input:not([type="checkbox"]) {
                        height: 2.9rem;
                        border-radius: 0.9rem;
                        background: #F6F6F4;
                        border-color: transparent;
                        padding-inline: 1rem;
                        font-size: 0.9rem;
                        transition: background 0.15s ease, border-color 0.15s ease;
                    }
                    .fl-auth input:not([type="checkbox"]):focus-visible {
                        background: #fff;
                        border-color: #0D3B2E;
                    }
                    /* not the password eye ([aria-pressed]): it stays a plain icon */
                    .fl-auth form button:not([role="checkbox"]):not(.underline):not([aria-pressed]) {
                        height: 2.9rem;
                        border-radius: 9999px;
                        font-family: 'DM Mono', ui-monospace, monospace;
                        font-size: 12px;
                        font-weight: 500;
                        letter-spacing: 0.14em;
                        text-transform: uppercase;
                        transition: transform 0.15s ease, box-shadow 0.15s ease;
                        box-shadow: 0 10px 24px -10px rgba(0,72,57,0.55);
                    }
                    .fl-auth form button:not([role="checkbox"]):not(.underline):not([aria-pressed]):hover {
                        transform: translateY(-2px);
                    }
                    .fl-auth input:-webkit-autofill,
                    .fl-auth input:-webkit-autofill:focus {
                        -webkit-box-shadow: 0 0 0 1000px #F6F6F4 inset;
                        -webkit-text-fill-color: #111111;
                        caret-color: #111111;
                    }
                    .fl-auth [role="checkbox"] { border-radius: 0.35rem; }
                    /* phones and tablets: one screen that follows light/dark, green button
                       (":root .fl-auth.fl-auth" outranks .dark .fl-auth in dark.css and the inline light palette) */
                    @media (max-width: 1023px) {
                        :root .fl-auth.fl-auth {
                            --primary: #22C55E !important; --color-primary: #22C55E !important;
                            --primary-foreground: #06281E !important; --color-primary-foreground: #06281E !important;
                            --ring: #22C55E !important; --color-ring: #22C55E !important;
                        }
                        :root .fl-auth.fl-auth label {
                            font-family: 'Figtree', system-ui, sans-serif;
                            font-size: 14px;
                            letter-spacing: normal;
                            text-transform: none;
                        }
                        :root .fl-auth.fl-auth input:not([type="checkbox"]) {
                            background: #FFFFFF;
                            border-color: rgba(17,17,17,0.12);
                        }
                        :root .fl-auth.fl-auth input:not([type="checkbox"]):focus-visible { border-color: #22C55E; }
                        :root .fl-auth.fl-auth form button:not([role="checkbox"]):not(.underline):not([aria-pressed]) {
                            font-family: 'Figtree', system-ui, sans-serif;
                            font-size: 15px;
                            font-weight: 700;
                            letter-spacing: normal;
                            text-transform: none;
                            box-shadow: 0 10px 30px -10px rgba(34,197,94,0.6);
                        }

                        :root.dark .fl-auth.fl-auth {
                            --background: #07130E !important; --color-background: #07130E !important;
                            --foreground: #FFFFFF !important; --color-foreground: #FFFFFF !important;
                            --muted-foreground: rgba(255,255,255,0.6) !important; --color-muted-foreground: rgba(255,255,255,0.6) !important;
                            --border: rgba(255,255,255,0.14) !important; --color-border: rgba(255,255,255,0.14) !important;
                            --input: rgba(255,255,255,0.14) !important; --color-input: rgba(255,255,255,0.14) !important;
                            color: #FFFFFF !important;
                            color-scheme: dark !important;
                        }
                        :root.dark .fl-auth.fl-auth label { color: rgba(255,255,255,0.85); }
                        :root.dark .fl-auth.fl-auth input:not([type="checkbox"]) {
                            background: rgba(255,255,255,0.03);
                            border-color: rgba(255,255,255,0.14);
                            color: #FFFFFF;
                        }
                        :root.dark .fl-auth.fl-auth input:not([type="checkbox"]):focus-visible {
                            background: rgba(255,255,255,0.05);
                            border-color: #22C55E;
                        }
                        :root.dark .fl-auth.fl-auth input:-webkit-autofill,
                        :root.dark .fl-auth.fl-auth input:-webkit-autofill:focus {
                            -webkit-box-shadow: 0 0 0 1000px #0E1F18 inset;
                            -webkit-text-fill-color: #FFFFFF;
                            caret-color: #FFFFFF;
                        }
                    }
                    .fl-auth a { text-underline-offset: 3px; }

                    @keyframes fl-rise {
                        from { opacity: 0; transform: translateY(14px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                    @keyframes fl-float {
                        0%, 100% { transform: translateY(0); }
                        50% { transform: translateY(-10px); }
                    }
                    .fl-rise { animation: fl-rise 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
                    .fl-rise-2 { animation-delay: 0.12s; }
                    .fl-rise-3 { animation-delay: 0.24s; }
                    .fl-float { animation: fl-float 7s ease-in-out infinite; }
                    .fl-float-slow { animation: fl-float 10s ease-in-out infinite reverse; }

                    @media (prefers-reduced-motion: reduce) {
                        .fl-rise, .fl-float, .fl-float-slow { animation: none !important; }
                        .fl-auth form button { transition: none !important; transform: none !important; }
                    }
                `}</style>
            </Head>

            <div className="fl-auth flex min-h-screen flex-col bg-white max-lg:bg-[#F3FCF4] lg:flex-row dark:max-lg:bg-[#07130E]" style={theme}>
                {/* ───────── LEFT / TOP: welcome panel ───────── */}
                <section
                    className="relative flex flex-col overflow-hidden px-6 pt-6 pb-24 text-white max-lg:hidden sm:px-10 lg:min-h-screen lg:w-[48%] lg:px-14 lg:pt-10 lg:pb-10"
                    style={{ background: 'linear-gradient(160deg, #005a47 0%, #0D3B2E 55%, #00352a 100%)' }}
                >
                    {/* lime glows + floating rings */}
                    <div className="pointer-events-none absolute -top-16 -left-16 h-72 w-72 rounded-full bg-[#22C55E]/25 blur-3xl" aria-hidden="true" />
                    <div className="pointer-events-none absolute right-10 bottom-24 h-64 w-64 rounded-full bg-[#727E6E]/40 blur-3xl" aria-hidden="true" />
                    <div className="fl-float pointer-events-none absolute top-1/3 right-[18%] hidden h-24 w-24 rounded-full border border-[#22C55E]/30 lg:block" aria-hidden="true" />
                    <div className="fl-float-slow pointer-events-none absolute bottom-[30%] left-[10%] hidden h-14 w-14 rounded-full bg-[#22C55E]/15 lg:block" aria-hidden="true" />

                    {/* logo — top only */}
                    <header className="relative z-10">
                        <Link href="/" className="inline-flex items-center" aria-label={BRAND}>
                            <Logo tone="light" />
                        </Link>
                    </header>

                    {/* words */}
                    <div className="relative z-10 flex flex-1 flex-col items-center justify-center py-10 text-center lg:items-start lg:text-left">
                        <p className="fl-rise mb-4 flex items-center gap-2 text-[11px] tracking-[0.18em] text-[#22C55E] uppercase" style={{ fontFamily: MONO }}>
                            <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                            Welcome to
                        </p>
                        <h2 className="fl-rise fl-rise-2 text-4xl leading-[1.05] font-semibold sm:text-5xl lg:text-6xl" style={{ letterSpacing: '-0.04em' }}>
                            From the field,
                            <br />
                            <span className="text-[#22C55E]">straight to market.</span>
                        </h2>
                        <p className="fl-rise fl-rise-3 mt-5 max-w-sm text-sm leading-relaxed text-white/70 sm:text-base">
                            {BRAND} connects local farmers and buyers, so fresh produce finds its way to the people who need it — fairly, simply and fast.
                        </p>
                    </div>

                    <p className="relative z-10 hidden text-[11px] tracking-[0.14em] text-white/45 uppercase lg:block" style={{ fontFamily: MONO }}>
                        © {new Date().getFullYear()} {BRAND}
                    </p>

                    {/* wavy edge — desktop (right side) */}
                    <svg
                        className="pointer-events-none absolute top-0 right-0 hidden h-full w-28 lg:block xl:w-36"
                        viewBox="0 0 100 800"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                    >
                        <path d="M100 0V800H34C-4 740 62 700 30 640C-2 580 56 520 24 460C-8 400 50 340 20 280C-10 220 46 160 22 100C8 60 40 30 30 0Z" fill="#727E6E" opacity="0.55" />
                        <path d="M100 0V800H48C10 740 76 700 44 640C12 580 70 520 38 460C6 400 64 340 34 280C4 220 60 160 36 100C22 60 54 30 44 0Z" fill="#22C55E" opacity="0.8" />
                        <path d="M100 0V800H62C24 740 90 700 58 640C26 580 84 520 52 460C20 400 78 340 48 280C18 220 74 160 50 100C36 60 68 30 58 0Z" fill="#FFFFFF" />
                    </svg>

                    {/* wavy edge — mobile / tablet (bottom) */}
                    <svg
                        className="pointer-events-none absolute right-0 bottom-0 left-0 h-20 w-full lg:hidden"
                        viewBox="0 0 800 100"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                    >
                        <path d="M0 100V48C90 14 150 78 250 50S420 6 540 46S720 74 800 34V100Z" fill="#727E6E" opacity="0.55" />
                        <path d="M0 100V62C100 30 170 88 270 62S430 24 550 60S720 86 800 52V100Z" fill="#22C55E" opacity="0.8" />
                        <path d="M0 100V76C110 50 190 98 290 76S440 44 560 74S730 96 800 70V100Z" fill="#FFFFFF" />
                    </svg>
                </section>

                {/* ───────── RIGHT / BOTTOM: form ───────── */}
                <main className="relative flex flex-1 flex-col bg-white max-lg:bg-[#F3FCF4] dark:max-lg:bg-[#07130E]">
                    {/* phones: back button, then the glowing brand mark over a soft green light */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,rgba(34,197,94,0.18),transparent_70%)] lg:hidden dark:bg-[radial-gradient(ellipse_at_top,rgba(34,197,94,0.22),transparent_70%)]" aria-hidden="true" />
                    <div className="relative px-5 pt-5 lg:hidden">
                        <div className="flex items-center justify-between">
                            <Link href="/" aria-label="Back to home" className={`flex size-11 items-center justify-center rounded-full ${ROUND}`}>
                                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                            </Link>
                            <AppearanceToggleDropdown className={`rounded-full ${ROUND} [&_button]:size-11 [&_button]:rounded-full [&_button]:hover:bg-transparent`} />
                        </div>
                        <div className="mx-auto -mt-2 flex size-28 items-center justify-center rounded-full ring-1 ring-[#22C55E]/15">
                            <div className="flex size-20 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#FFFFFF,#DCFCE7_75%)] shadow-[0_0_50px_rgba(34,197,94,0.35)] dark:bg-[radial-gradient(circle_at_35%_30%,#1f5a43,#07130E_70%)] ring-1 ring-[#22C55E]/40">
                                <LogoMark className="h-10 w-12" />
                            </div>
                        </div>
                    </div>
                    <div className="hidden justify-end px-10 pt-8 lg:flex">
                        <Link
                            href="/"
                            className="rounded-full bg-[#F6F6F4] px-5 py-2.5 text-[11px] tracking-[0.14em] text-[#0D3B2E] uppercase hover:bg-[#22C55E]/60"
                            style={{ fontFamily: MONO }}
                        >
                            Back to home
                        </Link>
                    </div>

                    <div className="relative flex flex-1 justify-center px-6 pt-4 pb-10 sm:px-10 lg:items-center lg:pt-2 lg:pb-12">
                        <div className="fl-rise fl-rise-2 w-full max-w-sm">
                            <div className="mb-8 text-center">
                                <h1 className="text-3xl leading-tight font-semibold text-[#111111] sm:text-4xl dark:max-lg:text-white" style={{ letterSpacing: '-0.035em' }}>
                                    {title}
                                </h1>
                                {description && <p className="mt-2 max-w-xs text-sm leading-snug text-[#111111]/65 mx-auto dark:max-lg:text-white/60">{description}</p>}
                                <span className="mt-5 block h-1 w-12 rounded-full bg-[#22C55E] mx-auto max-lg:hidden" />
                            </div>

                            {children}

                        </div>
                    </div>
                </main>
            </div>
        </>
    );
}