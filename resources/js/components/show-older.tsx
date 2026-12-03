import { router } from '@inertiajs/react';
import { useState } from 'react';

/** Lists load every open item plus the newest finished ones; this loads 20 more finished ones. older = how many are loaded now, null = none left. */
export default function ShowOlder({ older }: { older: number | null }) {
    const [busy, setBusy] = useState(false);
    if (older === null) return null;

    const more = () => {
        const query = Object.fromEntries(new URLSearchParams(window.location.search)); // keep ?tab= and the like
        router.get(window.location.pathname, { ...query, older: older + 20 }, {
            only: ['orders', 'older'],
            preserveScroll: true,
            preserveState: true,
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <button type="button" onClick={more} disabled={busy} className="fl-chip mx-auto flex disabled:opacity-60">
            {busy ? 'Loading…' : 'Show older orders'}
        </button>
    );
}
