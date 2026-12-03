/** Red unread count on a round navbar button. Messages and the bell share it so they always look the same. */
export default function CountBadge({ count }: { count: number }) {
    if (count <= 0) return null;

    return (
        <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none font-bold text-white ring-2 ring-white dark:ring-[#0F1E17]">
            {count > 9 ? '9+' : count}
        </span>
    );
}
