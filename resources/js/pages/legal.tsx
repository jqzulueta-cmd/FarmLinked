import { Head, Link } from '@inertiajs/react';

// Demo wording for a school project: have your adviser check it. Put your real contact email here.
const CONTACT = 'the FarmLinked administrator';

type Section = { title: string; points: string[] };

const docs: Record<'privacy' | 'cookies', { title: string; intro: string; sections: Section[] }> = {
    privacy: {
        title: 'Privacy Policy',
        intro: 'FarmLinked is a school project demo. This page explains what personal information it collects, following the Data Privacy Act of 2012 (RA 10173).',
        sections: [
            {
                title: 'What we collect',
                points: [
                    'Account details: name, email, password (stored scrambled), phone number and address.',
                    'Map locations you pin for delivery or pickup.',
                    'Your orders, payment records, messages, reviews and reports.',
                    'Sign-in records: time, IP address and browser.',
                ],
            },
            {
                title: 'Extra information from sellers',
                points: [
                    'Full name, phone number, farm name, address and size, and crops grown.',
                    'The type of government ID and a photo of it, and an optional farm photo.',
                    'A government ID is sensitive personal information. It is used only to check that a seller is real, and only admins can view it.',
                ],
            },
            {
                title: 'Who can see your information',
                points: [
                    'Admins, to approve sellers, settle disputes and handle reports.',
                    'A seller sees your order and name, and your delivery address and phone number after accepting the order. An assigned courier sees what is needed to deliver it.',
                    'Other users see your public details, such as your name on reviews and a seller’s farm name and pickup location.',
                    'To turn a map pin into an address, the location or search text is sent to OpenStreetMap.',
                ],
            },
            {
                title: 'How long we keep it',
                points: [
                    'Information is kept while your account exists. Order and payment history is kept after an account is deleted, with the account name and contact details removed.',
                    'Seller ID photos are not deleted automatically, even if the account is deleted. You can ask for them to be deleted.',
                ],
            },
            {
                title: 'Your rights',
                points: [
                    'You may ask to see, correct or delete your information, or withdraw your consent.',
                    `Send your request to ${CONTACT}. You may also complain to the National Privacy Commission.`,
                ],
            },
        ],
    },
    cookies: {
        title: 'Cookie Policy',
        intro: 'FarmLinked uses a few cookies and browser storage so the site works. It does not use advertising cookies.',
        sections: [
            {
                title: 'What is stored',
                points: [
                    'A sign-in cookie that keeps you logged in while you use the site.',
                    'A security cookie that protects forms from being sent by other websites.',
                    'A “remember me” cookie, only if you tick that box when logging in.',
                    'Your screen choices, such as light or dark mode and whether the side menu is open.',
                ],
            },
            {
                title: 'Other services',
                points: ['Fonts are loaded from Bunny Fonts and maps from OpenStreetMap. Your browser connects to them to show these.'],
            },
            {
                title: 'Your choice',
                points: ['You can delete or block cookies in your browser settings. If you do, signing in may stop working.'],
            },
        ],
    },
};

export default function Legal({ doc }: { doc: 'privacy' | 'cookies' }) {
    const page = docs[doc];

    return (
        <main className="min-h-screen bg-[#F3FCF5] px-4 py-10 dark:bg-neutral-950">
            <Head title={page.title} />
            <article className="mx-auto max-w-2xl space-y-6 fl-panel p-6 shadow-sm sm:p-8 dark:bg-neutral-900">
                <div className="space-y-2">
                    <h1 className="fl-title">{page.title}</h1>
                    <p className="text-sm text-muted-foreground">{page.intro}</p>
                </div>
                {page.sections.map((s) => (
                    <section key={s.title} className="space-y-2">
                        <h2 className="font-semibold text-[#0D3B2E] dark:text-[#D4F34A]">{s.title}</h2>
                        <ul className="list-disc space-y-1 pl-5 text-sm">
                            {s.points.map((p) => (
                                <li key={p}>{p}</li>
                            ))}
                        </ul>
                    </section>
                ))}
                <div className="flex flex-wrap gap-4 border-t pt-4 text-sm font-semibold text-[#0D3B2E] underline dark:text-[#D4F34A]">
                    <Link href="/">Back to FarmLinked</Link>
                    <Link href={doc === 'privacy' ? '/cookies' : '/privacy'}>{doc === 'privacy' ? 'Cookie Policy' : 'Privacy Policy'}</Link>
                </div>
            </article>
        </main>
    );
}
