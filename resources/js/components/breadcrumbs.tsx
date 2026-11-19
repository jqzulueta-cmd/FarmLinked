import { type BreadcrumbItem as BreadcrumbItemType } from '@/types';
import { Link } from '@inertiajs/react';
import { ChevronRight, Home } from 'lucide-react';
import { Fragment } from 'react';

const pill =
    'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D3B2E]/40';

export function Breadcrumbs({ breadcrumbs }: { breadcrumbs: BreadcrumbItemType[] }) {
    if (breadcrumbs.length === 0) return null;

    return (
        <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5">
                {breadcrumbs.map((item, index) => {
                    const isLast = index === breadcrumbs.length - 1;
                    const isFirst = index === 0;

                    return (
                        <Fragment key={index}>
                            {/* On phones only the current page is shown, to save space */}
                            <li className={isLast ? 'min-w-0' : 'hidden sm:block'}>
                                {isLast ? (
                                    <span
                                        aria-current="page"
                                        className={`${pill} max-w-[12rem] border-[#BFE3CF] bg-[#E8F5EE] font-semibold text-[#0D3B2E] dark:border-[#0D3B2E] dark:bg-[#0D3B2E]/40 dark:text-[#D4F34A]`}
                                    >
                                        <span className="truncate">{item.title}</span>
                                    </span>
                                ) : (
                                    <Link
                                        href={item.href}
                                        className={`${pill} border-[#D5DDD8] bg-white font-medium text-[#14201A] hover:bg-[#F6F8F6] dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:bg-neutral-800`}
                                    >
                                        {isFirst && <Home className="h-4 w-4 text-[#0D3B2E] dark:text-[#D4F34A]" />}
                                        {item.title}
                                    </Link>
                                )}
                            </li>

                            {!isLast && (
                                <li aria-hidden="true" className="hidden text-[#9AA7A0] sm:block">
                                    <ChevronRight className="h-4 w-4" />
                                </li>
                            )}
                        </Fragment>
                    );
                })}
            </ol>
        </nav>
    );
}