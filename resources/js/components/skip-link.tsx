/** First thing a keyboard user reaches: jumps past the navigation to the page (the layout's <main id="main">). */
export default function SkipLink() {
    return (
        <a
            href="#main"
            className="sr-only rounded-full bg-[#22C55E] px-4 py-2 text-sm font-bold text-[#052e16] focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100]"
        >
            Skip to content
        </a>
    );
}
