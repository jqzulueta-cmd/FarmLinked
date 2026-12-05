import { unitLabel } from '@/lib/units';
import type { PickupPoint } from '@/components/pickup-points';

export type ReceiptOrder = {
    number: string;
    buyer: string;
    total: number;
    delivery_fee: number;
    total_kg: number;
    fulfillment: string;
    address: string;
    pickup_points: PickupPoint[];
    phone: string;
    payment_method: string;
    payment_status: string;
    payment_reference: string | null;
    placed: string;
    items: { id: number; seller_id: number; seller: string; name: string; unit: string; quantity: number; kg: number; unit_price: number; subtotal: number }[];
};

const peso = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Printed receipt only (hidden on screen). Black on white, no backgrounds, so it prints cleanly. */
export default function PrintReceipt({ order }: { order: ReceiptOrder }) {
    const pickup = order.fulfillment === 'pickup';
    const paid = order.payment_status === 'paid';
    const method = order.payment_method === 'online' ? 'Online payment' : pickup ? 'Cash on pickup' : 'Cash on delivery';
    const label = 'text-[10px] font-bold tracking-widest text-neutral-500 uppercase';

    return (
        <div className="hidden bg-white text-[12px] leading-relaxed text-black print:fixed print:inset-0 print:z-50 print:block print:p-[16mm]">
            <div className="flex items-start justify-between border-b-2 border-black pb-3">
                <div>
                    <p className="text-2xl font-extrabold tracking-tight">FarmLinked</p>
                </div>
                <div className="text-right">
                    <p className="text-lg font-bold tracking-wide">ORDER RECEIPT</p>
                    <p className="font-mono">{order.number}</p>
                    <p className="text-neutral-600">{order.placed}</p>
                </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-6">
                <div>
                    <p className={label}>Billed to</p>
                    <p className="font-semibold">{order.buyer}</p>
                    <p>{order.phone}</p>
                </div>
                <div>
                    <p className={label}>Payment</p>
                    <p className="font-semibold">
                        {method} · <span className={paid ? 'text-green-800' : ''}>{paid ? 'PAID' : order.payment_status === 'refunded' ? 'REFUNDED' : order.payment_status === 'cancelled' ? 'NOT CHARGED' : order.payment_method === 'online' ? 'NOT PAID YET' : 'PAY ON ' + (pickup ? 'PICKUP' : 'DELIVERY')}</span>
                    </p>
                    {order.payment_reference && <p className="font-mono text-[11px]">Ref: {order.payment_reference}</p>}
                </div>
            </div>

            <table className="mt-5 w-full border-collapse text-left">
                <thead>
                    <tr className="border-y border-black text-[10px] tracking-widest uppercase">
                        <th className="py-1.5 pr-2">Item</th>
                        <th className="py-1.5 pr-2">Seller</th>
                        <th className="py-1.5 pr-2 text-right">Qty</th>
                        <th className="py-1.5 pr-2 text-right">Unit price</th>
                        <th className="py-1.5 text-right">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    {order.items.map((i) => (
                        <tr key={i.id} className="border-b border-neutral-300 align-top">
                            <td className="py-1.5 pr-2 font-medium">{i.name}</td>
                            <td className="py-1.5 pr-2">{i.seller}</td>
                            <td className="py-1.5 pr-2 text-right">
                                {i.quantity} {unitLabel(i.unit)}
                            </td>
                            <td className="py-1.5 pr-2 text-right">
                                {peso(i.unit_price)} / {unitLabel(i.unit)}
                            </td>
                            <td className="py-1.5 text-right font-medium">{peso(i.subtotal)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="mt-3 ml-auto w-64 space-y-1">
                {order.delivery_fee > 0 && (
                    <div className="flex justify-between">
                        <span>Delivery fee</span>
                        <span>{peso(order.delivery_fee)}</span>
                    </div>
                )}
                <div className="flex justify-between border-t-2 border-black pt-1 text-base font-bold">
                    <span>TOTAL</span>
                    <span>{peso(order.total)}</span>
                </div>
            </div>

            <div className="mt-5 border border-neutral-400 p-3">
                <p className={label}>{pickup ? 'Pickup details' : 'Deliver to'}</p>
                {pickup ? (
                    order.pickup_points.map((p) => (
                        <p key={p.seller}>
                            <span className="font-semibold">{p.seller}:</span> {p.address ?? 'meet-up point not set yet'}
                            {p.note ? ` (${p.note})` : ''}
                        </p>
                    ))
                ) : (
                    <p>{order.address}</p>
                )}
            </div>

            <p className="mt-6 border-t border-neutral-300 pt-3 text-center text-[11px] text-neutral-600">
                Thank you for buying from local farmers.
            </p>
        </div>
    );
}
