import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Link, router, usePage } from '@inertiajs/react';
import { Bell } from 'lucide-react';
import { useEffect } from 'react';

type Notification = { text: string; href: string };

/** Bell with the shared `notifications` prop; refreshes it every 15 s. `className` styles the trigger for light or dark headers. */
export default function NotificationsBell({ className }: { className: string }) {
    const { notifications = [] } = usePage<{ notifications?: Notification[] }>().props;

    useEffect(() => {
        const t = setInterval(() => router.reload({ only: ['notifications'] }), 15000);
        return () => clearInterval(t);
    }, []);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger aria-label={`Notifications (${notifications.length})`} className={`relative ${className}`}>
                <Bell className="h-4 w-4" aria-hidden="true" />
                {notifications.length > 0 && <span className="absolute -top-1 -right-1 rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">{notifications.length}</span>}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
                {notifications.length === 0 && <p className="p-3 text-sm text-muted-foreground">You are all caught up.</p>}
                {notifications.map((n, i) => (
                    <DropdownMenuItem key={i} asChild>
                        <Link href={n.href} className="block text-sm whitespace-normal">
                            {n.text}
                        </Link>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
