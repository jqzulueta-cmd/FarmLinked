import { Check } from 'lucide-react';

/** Step tracker: everything up to `at` is done. */
export default function ProgressSteps({ steps, at }: { steps: string[]; at: number }) {
    return (
        <ol className="flex border-b px-2 py-4 sm:px-5">
            {steps.map((label, i) => (
                <li key={label} aria-current={i === at ? 'step' : undefined} className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
                    {i > 0 && <span className={`absolute top-3 right-1/2 h-0.5 w-full ${i <= at ? 'bg-[#0D3B2E] dark:bg-[#22C55E]' : 'bg-border'}`} aria-hidden="true" />}
                    <span
                        className={`relative z-[1] flex h-6 w-6 items-center justify-center rounded-full ${
                            i <= at ? 'bg-[#0D3B2E] text-[#D4F34A] dark:bg-[#22C55E] dark:text-[#0D3B2E]' : 'border-2 bg-white dark:bg-neutral-900'
                        }`}
                    >
                        {i <= at && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </span>
                    <span className={`px-1 text-xs ${i <= at ? 'font-bold' : 'text-muted-foreground'}`}>
                        {label}
                        <span className="sr-only">{i <= at ? ' (done)' : ' (not yet)'}</span>
                    </span>
                </li>
            ))}
        </ol>
    );
}
