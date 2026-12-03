type State = { cancelled: boolean; delivered: boolean; unpaid: boolean; status: string; pickup: boolean; preorder: boolean };

/** Plain status label and colour of an order, shared by the Orders list and the order page. */
export function orderStatus({ cancelled, delivered, unpaid, status, pickup, preorder }: State) {
    if (cancelled) return { text: 'Cancelled', tone: 'bg-red-100 text-red-800' };
    if (delivered) return { text: pickup ? 'Picked up' : 'Delivered', tone: 'bg-green-100 text-green-800' };
    if (unpaid) return { text: 'Waiting for payment', tone: 'bg-orange-100 text-orange-800' };
    if (status === 'shipped') return { text: pickup ? 'Ready for pickup' : 'On the way', tone: 'bg-sky-100 text-sky-800' };
    if (preorder) return { text: 'Pre-order', tone: 'bg-amber-100 text-amber-800' };
    if (status === 'confirmed') return { text: 'Preparing', tone: 'bg-green-100 text-green-800' };
    return { text: 'Waiting for seller', tone: 'bg-amber-100 text-amber-800' };
}
