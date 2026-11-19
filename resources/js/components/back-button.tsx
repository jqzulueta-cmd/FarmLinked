import { router } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

/** Goes to the previous page; opens `fallback` when the tab has no history (e.g. opened from a link). */
export default function BackButton({ fallback }: { fallback: string }) {
    return (
        <button
            type="button"
            onClick={() => (window.history.length > 1 ? window.history.back() : router.visit(fallback))}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border print:hidden bg-white px-4 text-sm font-semibold text-[#0D3B2E] transition hover:bg-[#E8F5EE] dark:bg-neutral-900 dark:text-white dark:hover:bg-neutral-800"
        >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
        </button>
    );
}
