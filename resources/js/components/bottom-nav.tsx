import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Link, usePage } from '@inertiajs/react';
import { Ellipsis, type LucideIcon } from 'lucide-react';

export type NavTab = { title: string; href: string; icon: LucideIcon };

/** Phone and tablet navigation: always visible at the bottom, nothing to scroll sideways. */
export default function BottomNav({ label, tabs, more, wide = false }: { label: string; tabs: NavTab[]; more: { title: string; href: string }[]; wide?: boolean }) {
    const path = usePage().url.split('?')[0];
    const item = (on: boolean) =>
        `flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${on ? 'font-extrabold text-[#0D3B2E] dark:text-[#22C55E]' : 'font-medium text-[#5A6B62] dark:text-white/70'}`;
    const pill = (on: boolean) => `flex h-7 w-12 items-center justify-center rounded-full ${on ? 'bg-[#D4F34A] text-[#0D3B2E]' : ''}`;
    const inMore = more.some((m) => m.href === path);

    return (
        <nav aria-label={label} className={`fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8DF] bg-white pb-[env(safe-area-inset-bottom)] print:hidden dark:border-white/10 dark:bg-neutral-900 ${wide ? 'xl:hidden' : 'lg:hidden'}`}>
            <div className="mx-auto flex h-16 max-w-xl items-stretch">
                {tabs.map((t) => (
                    <Link key={t.href} href={t.href} aria-current={path === t.href ? 'page' : undefined} className={item(path === t.href)}>
                        <span className={pill(path === t.href)}>
                            <t.icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="max-w-full truncate">{t.title}</span>
                    </Link>
                ))}
                <DropdownMenu>
                    <DropdownMenuTrigger className={item(inMore)}>
                        <span className={pill(inMore)}>
                            <Ellipsis className="h-5 w-5" aria-hidden="true" />
                        </span>
                        More
                    </DropdownMenuTrigger>
                    <DropdownMenuContent side="top" align="end" className="w-60">
                        {more.map((m) => (
                            <DropdownMenuItem key={m.href} asChild>
                                <Link href={m.href} className="w-full py-3">
                                    {m.title}
                                </Link>
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </nav>
    );
}
