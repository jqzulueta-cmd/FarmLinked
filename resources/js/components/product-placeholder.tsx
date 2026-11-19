import { Apple, Carrot, Drumstick, Egg, Leaf, Wheat } from 'lucide-react';

const icons = { Vegetables: Carrot, Fruits: Apple, 'Meat and Poultry': Drumstick, Eggs: Egg, 'Rice and Grains': Wheat } as const;

/** Shown when a product has no photo yet: an icon for its category instead of a wrong picture. */
export default function ProductPlaceholder({ category, className = '' }: { category: string | null; className?: string }) {
    const Icon = (category && icons[category as keyof typeof icons]) || Leaf;

    return (
        <div className={`flex h-full w-full flex-col items-center justify-center gap-2 text-[13px] text-[#0D3B2E]/70 dark:text-white/60 ${className}`}>
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#2F8F4E] shadow-sm dark:bg-neutral-800">
                <Icon className="h-7 w-7" aria-hidden="true" />
            </span>
            {category ?? 'Fresh produce'}
        </div>
    );
}
