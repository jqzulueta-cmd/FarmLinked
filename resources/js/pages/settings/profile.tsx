import { type BreadcrumbItem, type SharedData } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { FormEventHandler, useRef } from 'react';

import DeleteUser from '@/components/delete-user';
import HeadingSmall from '@/components/heading-small';
import InputError from '@/components/input-error';
import LocationMap from '@/components/location-map';
import ProfilePhoto from '@/components/profile-photo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { phoneDigits } from '@/lib/limits';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Profile settings',
        href: '/settings/profile',
    },
];

export default function Profile({ mustVerifyEmail, status, deleteBlockers }: { mustVerifyEmail: boolean; status?: string; deleteBlockers: { text: string; href: string }[] }) {
    const { auth } = usePage<SharedData>().props;

    const me = auth.user as SharedData['auth']['user'] & { role?: string; phone?: string | null; address?: string | null; landmark?: string | null; address_lat?: number | null; address_lng?: number | null };
    const delivers = me.role === 'buyer' || me.role === 'farmer'; // the accounts that can order produce

    const { data, setData, patch, errors, processing, recentlySuccessful } = useForm({
        name: me.name,
        email: me.email,
        phone: me.phone ?? '',
        address: me.address ?? '',
        landmark: me.landmark ?? '',
        address_lat: me.address_lat ?? null,
        address_lng: me.address_lng ?? null,
        email_order_updates: (me as { email_order_updates?: boolean }).email_order_updates ?? true,
    });
    const typed = useRef(Boolean(me.address) && me.address_lat == null); // text the user typed is never replaced by the map

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        patch(route('profile.update'));
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Profile settings" />

            <SettingsLayout>
                <div className="space-y-6">
                    <HeadingSmall title="Profile information" description="Update your name, contact and delivery details" />

                    <ProfilePhoto name={me.name} src={me.avatar} isSeller={me.role === 'farmer'} />

                    <form onSubmit={submit} className="space-y-6">
                        <div className="grid gap-2">
                            <Label htmlFor="name">Name</Label>

                            <Input
                                id="name"
                                className="mt-1 block w-full"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                required
                                autoComplete="name"
                                placeholder="Full name"
                            />

                            <InputError className="mt-2" message={errors.name} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="email">Email address</Label>

                            <Input
                                id="email"
                                type="email"
                                className="mt-1 block w-full"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                required
                                autoComplete="username"
                                placeholder="Email address"
                            />

                            <InputError className="mt-2" message={errors.email} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="phone">Phone number</Label>
                            <Input
                                id="phone"
                                type="tel"
                                inputMode="numeric"
                                className="mt-1 block w-full"
                                value={data.phone}
                                onChange={(e) => setData('phone', phoneDigits(e.target.value))}
                                autoComplete="tel"
                                placeholder="09xx xxx xxxx"
                            />
                            <InputError className="mt-2" message={errors.phone} />
                        </div>

                        {delivers && (
                            <div className="grid gap-2">
                                <p className="text-sm font-medium">Delivery location</p>
                                <p className="text-sm text-neutral-600">Type your address and tap the map to pin your place. Checkout uses them to fill in your delivery details.</p>
                                <LocationMap
                                    initial={data.address_lat !== null && data.address_lng !== null ? { lat: Number(data.address_lat), lng: Number(data.address_lng) } : null}
                                    onAddress={(a) => {
                                        if (!typed.current) setData((d) => ({ ...d, address: a.slice(0, 500) }));
                                    }}
                                    onPin={(lat, lng) => setData((d) => ({ ...d, address_lat: lat, address_lng: lng, address: typed.current ? d.address : '' }))}
                                />
                                <Label htmlFor="address">Delivery address</Label>
                                <textarea
                                    id="address"
                                    rows={3}
                                    maxLength={500}
                                    className="border-input w-full rounded-md border bg-transparent px-3 py-2 text-sm"
                                    value={data.address}
                                    onChange={(e) => {
                                        typed.current = e.target.value.trim() !== '';
                                        setData('address', e.target.value);
                                    }}
                                    placeholder="Type your address, or pin the map to fill this"
                                />
                                <InputError message={errors.address} />
                                <Label htmlFor="landmark">House no. and landmark</Label>
                                <Input
                                    id="landmark"
                                    maxLength={150}
                                    className="block w-full"
                                    value={data.landmark}
                                    onChange={(e) => setData('landmark', e.target.value)}
                                    placeholder="e.g. Blk 2 Lot 5, beside the chapel"
                                />
                                <InputError message={errors.landmark} />
                            </div>
                        )}

                        {mustVerifyEmail && auth.user.email_verified_at === null && (
                            <div>
                                <p className="mt-2 text-sm text-neutral-800">
                                    Your email address is unverified.
                                    <Link
                                        href={route('verification.send')}
                                        method="post"
                                        as="button"
                                        className="rounded-md text-sm text-neutral-600 underline hover:text-neutral-900 focus:ring-2 focus:ring-offset-2 focus:outline-hidden"
                                    >
                                        Click here to re-send the verification email.
                                    </Link>
                                </p>

                                {status === 'verification-link-sent' && (
                                    <div className="mt-2 text-sm font-medium text-green-600">
                                        A new verification link has been sent to your email address.
                                    </div>
                                )}
                            </div>
                        )}

                        {me.role !== 'admin' && (
                            <label className="flex items-start gap-3 text-sm">
                                <input
                                    type="checkbox"
                                    className="mt-0.5 h-4 w-4 accent-[#22C55E]"
                                    checked={data.email_order_updates}
                                    onChange={(e) => setData('email_order_updates', e.target.checked)}
                                />
                                <span>
                                    <span className="font-semibold">Email me about my orders</span>
                                    <span className="block text-muted-foreground">New orders, accepted, shipped, delivered, cancellations and problem reports.</span>
                                </span>
                            </label>
                        )}

                        <div className="flex items-center gap-4">
                            <Button disabled={processing}>Save</Button>

                            <Transition
                                show={recentlySuccessful}
                                enter="transition ease-in-out"
                                enterFrom="opacity-0"
                                leave="transition ease-in-out"
                                leaveTo="opacity-0"
                            >
                                <p className="text-sm text-neutral-600">Saved</p>
                            </Transition>
                        </div>
                    </form>
                </div>

                {me.role !== 'admin' && <DeleteUser blockers={deleteBlockers} />}
            </SettingsLayout>
        </AppLayout>
    );
}
