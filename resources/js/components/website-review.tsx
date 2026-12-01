import { Stars } from '@/components/stars';
import { useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

type Saved = { rating: number; comment: string | null } | null;

const card = 'space-y-3 fl-panel p-5 dark:border-white/10 dark:bg-neutral-900';
const primary = 'h-11 rounded-full bg-[#0D3B2E] px-6 text-sm font-bold text-[#D4F34A] hover:bg-[#1B4E3E] disabled:opacity-50';

/** Rate the FarmLinked website itself. One review per user; the form closes once sent. */
export default function WebsiteReview({ saved }: { saved: Saved }) {
    const form = useForm({ rating: 0, comment: '' });
    const [editing, setEditing] = useState(false);

    const clear = () => {
        form.setData({ rating: 0, comment: '' });
        form.clearErrors();
        setEditing(false);
    };
    const edit = () => {
        form.setData({ rating: saved?.rating ?? 0, comment: saved?.comment ?? '' });
        setEditing(true);
    };
    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/website-review', { preserveScroll: true, onSuccess: clear });
    };

    if (saved && !editing) {
        return (
            <div className={card}>
                <h2 className="text-lg font-bold text-[#0D3B2E] dark:text-white">Rate FarmLinked</h2>
                <p className="text-sm text-muted-foreground">Your review was sent. Thank you.</p>
                <div>
                    <Stars value={saved.rating} size={26} />
                </div>
                {saved.comment && <p className="text-sm break-words whitespace-pre-line">{saved.comment}</p>}
                <button type="button" onClick={edit} className={primary}>
                    Update review
                </button>
            </div>
        );
    }

    return (
        <form onSubmit={submit} className={card}>
            <h2 className="text-lg font-bold text-[#0D3B2E] dark:text-white">Rate FarmLinked</h2>
            <p className="text-sm text-muted-foreground">How is the website working for you?</p>
            <Stars value={form.data.rating} onPick={(n) => form.setData('rating', n)} size={26} />
            <textarea
                value={form.data.comment}
                onChange={(e) => form.setData('comment', e.target.value)}
                maxLength={1000}
                rows={3}
                aria-label="Website review"
                placeholder="Write a short review (optional)"
                className="w-full rounded-xl border bg-transparent p-3 text-sm outline-none focus:border-[#0D3B2E]"
            />
            {(form.errors.rating || form.errors.comment) && <p className="text-sm text-red-600">{form.errors.rating ?? form.errors.comment}</p>}
            <div className="flex gap-2">
                <button type="submit" disabled={form.processing || !form.data.rating} className={primary}>
                    Send
                </button>
                <button type="button" onClick={clear} disabled={form.processing} className="h-11 rounded-full border px-6 text-sm font-semibold hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10">
                    Cancel
                </button>
            </div>
        </form>
    );
}
