import InputError from '@/components/input-error';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useInitials } from '@/hooks/use-initials';
import { confirmAsk } from '@/lib/ask';
import { router } from '@inertiajs/react';
import { ChangeEvent, useRef, useState } from 'react';

/** Profile picture: saved as soon as a file is picked, separate from the profile form. */
export default function ProfilePhoto({ name, src, isSeller }: { name: string; src?: string | null; isSeller: boolean }) {
    const getInitials = useInitials();
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const upload = (e: ChangeEvent<HTMLInputElement>) => {
        const photo = e.target.files?.[0];
        e.target.value = ''; // so picking the same file again still works
        if (!photo) return;
        if (photo.size > 2 * 1024 * 1024) return setError('The photo must be 2 MB or smaller.');
        setError('');
        router.post(
            '/settings/profile/photo',
            { photo },
            { forceFormData: true, preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false), onError: (errors) => setError(errors.photo ?? 'The photo was not saved.') },
        );
    };

    const remove = async () => {
        if (!(await confirmAsk({ title: 'Remove your photo?', message: 'Your initials will show instead.', action: 'Remove', danger: true }))) return;
        setError('');
        router.delete('/settings/profile/photo', { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false) });
    };

    return (
        <div className="flex flex-wrap items-center gap-4">
            <Avatar className="h-20 w-20">
                {src && <AvatarImage src={src} alt={`Photo of ${name}`} />}
                <AvatarFallback className="bg-[#0D3B2E] text-xl font-bold text-[#22C55E]">{getInitials(name)}</AvatarFallback>
            </Avatar>
            <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
                        {busy ? 'Saving…' : src ? 'Change photo' : 'Add photo'}
                    </Button>
                    {src && (
                        <Button type="button" variant="ghost" disabled={busy} onClick={remove}>
                            Remove
                        </Button>
                    )}
                </div>
                <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={upload} />
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    JPG, PNG or WEBP, up to 2 MB.{isSeller && ' Other users can see it on the Farmers page.'}
                </p>
                <InputError message={error} />
            </div>
        </div>
    );
}
