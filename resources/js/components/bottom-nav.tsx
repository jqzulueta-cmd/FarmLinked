import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Link, usePage } from '@inertiajs/react';
import { Ellipsis, type LucideIcon } from 'lucide-react';

export type NavTab = { title: string; href: string; icon: LucideIcon };

/** Phone and tablet navigation: a floating pill; the current place shows its name, the rest are icons. */
export default function BottomNav({ label, tabs, more, wide = false }: { label: string; tabs: NavTab[]; more: { title: string; href: string; icon?: LucideIcon }[]; wide?: boolean }) {
    const path = usePage().url.split('?')[0];
    const item = (on: boolean) =>
        `flex h-12 shrink-0 items-center justify-center gap-2 rounded-full text-sm transition-all ${on ? 'bg-[#22C55E] px-4 font-bold text-[#0D3B2E]' : 'w-12 text-[#0D3B2E]/70 hover:bg-[#0D3B2E]/5 hover:text-[#0D3B2E] dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white'}`;
    const inMore = more.some((m) => m.href === path);
    // icon-only tabs keep their name for screen readers
    const name = (on: boolean, title: string) => <span className={on ? 'whitespace-nowrap' : 'sr-only'}>{title}</span>;

    return (
        <nav
            aria-label={label}
            className={`fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 print:hidden ${wide ? 'xl:hidden' : 'lg:hidden'}`}
        >
            <div className="mx-auto flex h-16 max-w-md items-center justify-between rounded-full bg-white px-2 shadow-[0_12px_30px_-8px_rgba(13,59,46,0.35)] ring-1 ring-[#0D3B2E]/10 dark:bg-[#0F1E17] dark:shadow-[0_12px_30px_-8px_rgba(13,59,46,0.55)] dark:ring-white/10">
                {tabs.map((t) => (
                    <Link key={t.href} href={t.href} aria-current={path === t.href ? 'page' : undefined} title={t.title} className={item(path === t.href)}>
                        <t.icon className="h-5 w-5" aria-hidden="true" />
                        {name(path === t.href, t.title)}
                    </Link>
                ))}
                <DropdownMenu>
                    <DropdownMenuTrigger title="More" className={item(inMore)}>
                        <Ellipsis className="h-5 w-5" aria-hidden="true" />
                        {name(inMore, 'More')}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent side="top" align="end" className="w-60">
                        {more.map((m) => (
                            <DropdownMenuItem key={m.href} asChild>
                                <Link href={m.href} className="w-full gap-3 py-3">
                                    {m.icon && <m.icon className="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" aria-hidden="true" />}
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
