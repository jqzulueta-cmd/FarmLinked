import { Star } from 'lucide-react';

// Read-only stars; pass onPick to make them a rating input.
export function Stars({ value, onPick, size = 14 }: { value: number; onPick?: (n: number) => void; size?: number }) {
    return (
        <span className="inline-flex" role={onPick ? 'radiogroup' : 'img'} aria-label={`${value} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((n) => {
                const star = <Star width={size} height={size} className={n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-neutral-500'} />;
                return onPick ? (
                    // p-1.5: each star is a finger-sized target when it is an input
                    <button key={n} type="button" role="radio" aria-checked={n === value} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onPick(n)} className="p-1.5">

                        {star}
                    </button>
                ) : (
                    <span key={n}>{star}</span>
                );
            })}
        </span>
    );
}
