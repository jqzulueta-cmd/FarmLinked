/** A private photo, closed until asked for, shown on the same page. */
export function PhotoView({ src, label }: { src?: string | null; label: string }) {
    if (!src) return null;

    return (
        <details className="w-full text-xs print:hidden">
            <summary className="cursor-pointer font-bold text-[#0D3B2E] underline dark:text-[#D4F34A]">{label}</summary>
            <img src={src} alt={label} loading="lazy" className="mt-2 max-h-72 max-w-full rounded-xl border" />
        </details>
    );
}
