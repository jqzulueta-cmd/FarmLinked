import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useInitials } from '@/hooks/use-initials';
import { MapPin, Package, Star } from 'lucide-react';

export type Profile = { role: string; since: string | null; rating?: number | null; reviews?: number; top?: boolean; place?: string | null; products?: number };

export const ROLE: Record<string, string> = { farmer: 'Farmer', courier: 'Courier', admin: 'FarmLinked admin', buyer: 'Buyer' };

export function Face({ name, src, className = 'size-11' }: { name: string; src: string | null; className?: string }) {
    const initials = useInitials();
    return (
        <Avatar className={`${className} shrink-0`}>
            {src && <AvatarImage src={src} alt="" />}
            <AvatarFallback className="bg-[#DCFCE7] font-bold text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#4ADE80]">{initials(name)}</AvatarFallback>
        </Avatar>
    );
}

/** A member's public card: role, Top seller, rating, place, products on sale, member since. */
export default function ProfileDialog({ open, onOpenChange, name, avatar, profile }: { open: boolean; onOpenChange: (o: boolean) => void; name: string; avatar: string | null; profile: Profile }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-3xl text-center sm:rounded-3xl">
                <div className="flex flex-col items-center gap-3">
                    <Face name={name} src={avatar} className="size-20 text-2xl" />
                    <div>
                        <DialogTitle className="text-xl">{name}</DialogTitle>
                        <DialogDescription className="mt-1 flex items-center justify-center gap-2">
                            {ROLE[profile.role] ?? 'Member'}
                            {profile.top && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-neutral-900">Top seller</span>}
                        </DialogDescription>
                    </div>
                </div>
                {profile.rating !== undefined && (
                    <p className="flex items-center justify-center gap-1.5 text-sm">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                        {profile.rating !== null ? <><b>{profile.rating}</b> from {profile.reviews} {profile.reviews === 1 ? 'rating' : 'ratings'}</> : 'No ratings yet'}
                    </p>
                )}
                <ul className="space-y-2 rounded-2xl bg-[#F3FCF4] p-4 text-left text-sm dark:bg-neutral-800">
                    {profile.place && (
                        <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />{profile.place}</li>
                    )}
                    {profile.products !== undefined && (
                        <li className="flex gap-2"><Package className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />{profile.products} {profile.products === 1 ? 'product' : 'products'} on sale</li>
                    )}
                    {profile.since && <li className="text-muted-foreground">On FarmLinked since {profile.since}</li>}
                </ul>
            </DialogContent>
        </Dialog>
    );
}
