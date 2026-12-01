import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Link, router, usePage } from '@inertiajs/react';
import { Bell, Check, Package, Truck, Info, MessageSquare } from 'lucide-react';
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';

type Notification = {
    text: string;
    href: string;
    at: string;
    category?: string;
    is_read?: boolean;
};

// Groups differ by role: buyers/sellers get orders/deliveries, admins get people/records
type NotificationsData = Record<string, Notification[]>;
const LABELS: Record<string, string> = { all: 'All', orders: 'Orders', deliveries: 'Deliveries', people: 'People', records: 'Records', others: 'Others' };

export default function NotificationsBell({ className }: { className: string }) {
    const { notifications } = usePage<{ notifications?: NotificationsData }>().props;
    const [tab, setTab] = useState('all');


    const data = notifications ?? {};
    const currentList = data[tab] ?? [];
    const unreadCount = data.all?.length ?? 0;

    const tabs = Object.entries(data).map(([id, list]) => ({ id, label: LABELS[id] ?? id, count: list.length }));

    const markAllRead = () => {
        router.post('/notifications/read', { at: new Date().toISOString() }, {
            preserveScroll: true,
            only: ['notifications']
        });
    };

    const getIcon = (n: Notification) => {
        if (n.category === 'orders') return <Package className="h-4 w-4 text-blue-500" />;
        if (n.category === 'deliveries') return <Truck className="h-4 w-4 text-amber-500" />;
        if (n.text.includes('message')) return <MessageSquare className="h-4 w-4 text-green-500" />;
        return <Info className="h-4 w-4 text-neutral-400" />;
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger aria-label={`Notifications (${unreadCount})`} className={`relative rounded-full p-2 transition-colors ${className}`}>
                <Bell className="h-5 w-5" aria-hidden="true" />
                {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[min(380px,calc(100vw-1rem))] overflow-hidden rounded-3xl border-none bg-white p-0 shadow-2xl dark:bg-neutral-900">
                <div className="flex items-center justify-between border-b p-4 pb-2 dark:border-white/10">
                    <div>
                        <h3 className="text-base font-bold text-[#0D3B2E] dark:text-white">Notifications</h3>
                        <p className="flex items-center gap-1.5 text-[11px] text-green-600 dark:text-green-400">
                            <span className="relative flex h-2 w-2">
                                <span className="absolute inline h-full w-full animate-ping rounded-full bg-green-400 opacity-75"></span>
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500"></span>
                            </span>
                            Live, updates every few seconds
                        </p>
                    </div>
                    <button
                        onClick={markAllRead}
                        className="flex items-center gap-1 text-xs font-semibold text-[#0D3B2E] hover:underline dark:text-[#D4F34A]"
                    >
                        <Check className="h-3.5 w-3.5" />
                        Mark all read
                    </button>
                </div>

                <div className="flex gap-1 overflow-x-auto px-4 py-3 no-scrollbar dark:border-white/5">
                    {tabs.map((t) => (
                        <button
                            key={t.id}
                            onClick={() => setTab(t.id)}
                            className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                                tab === t.id
                                    ? 'bg-[#3D1A3D] text-white'
                                    : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/5'
                            }`}
                        >
                            {t.label}
                            {t.count > 0 && (
                                <span className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] ${
                                    tab === t.id ? 'bg-[#D4F34A] text-[#3D1A3D]' : 'bg-red-500 text-white'
                                }`}>
                                    {t.count}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                <div className="max-h-[400px] overflow-y-auto divide-y dark:divide-white/5">
                    {currentList.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div className="mb-3 rounded-full bg-neutral-100 p-3 dark:bg-white/5">
                                <Bell className="h-6 w-6 text-neutral-400" />
                            </div>
                            <p className="text-sm font-medium text-neutral-500">No notifications in this category</p>
                        </div>
                    ) : (
                        currentList.map((n, i) => (
                            <Link
                                key={i}
                                href={n.href}
                                onClick={() => markAllRead()}
                                className="group relative flex gap-3 bg-white p-4 transition-colors hover:bg-neutral-50 dark:bg-transparent dark:hover:bg-white/5"
                            >
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/20">
                                    {getIcon(n)}
                                </div>
                                <div className="min-w-0 flex-1 space-y-1">
                                    <p className="text-[13px] leading-tight font-bold text-[#0D3B2E] group-hover:text-black dark:text-neutral-200 dark:group-hover:text-white">
                                        {n.text}
                                    </p>
                                    <p className="text-[11px] text-neutral-400">
                                        {formatDistanceToNow(new Date(n.at), { addSuffix: true })}
                                    </p>
                                </div>
                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-red-500"></span>
                            </Link>
                        ))
                    )}
                </div>

                {currentList.length > 0 && (
                    <div className="border-t p-2 text-center dark:border-white/10">
                        <Link href="/notifications" className="text-[11px] font-bold text-neutral-400 hover:text-[#0D3B2E] dark:hover:text-white">
                            VIEW ALL NOTIFICATIONS
                        </Link>
                    </div>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}