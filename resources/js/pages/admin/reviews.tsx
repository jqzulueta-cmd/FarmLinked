import { confirmAsk } from '@/lib/ask';
import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Badge, Card, Page, Stat, date } from '@/components/admin-ui';

const Stars = ({ n }: { n: number }) => (
  <span className="text-amber-600">{'★'.repeat(n)}<span className="text-black/15">{'★'.repeat(5 - n)}</span></span>
);

type Review = { id: number; rating: number; comment: string | null; is_hidden: boolean; created_at: string; reviewer: string | null; product?: string | null; seller?: string | null };

export default function Reviews({ reviews: website, productReviews }: { reviews: Review[]; productReviews: Review[] }) {
  const { url } = usePage();
  const [tab, setTab] = useState<'product' | 'website'>('product');
  // the bell links here with ?tab=website, also while this page is already open
  useEffect(() => {
    if (url.includes('tab=website')) setTab('website');
  }, [url]);
  const reviews = tab === 'product' ? productReviews : website;
  const base = tab === 'product' ? '/admin/product-reviews' : '/admin/reviews';
  const visible = reviews.filter((r) => !r.is_hidden);
  const average = visible.length ? Math.round((visible.reduce((a, r) => a + r.rating, 0) / visible.length) * 10) / 10 : 0;
  const post = (url: string) => router.post(url, {}, { preserveScroll: true });

  return (
    <>
      <Head title="Reviews" />
      <Page title="Reviews" subtitle="Hide or remove bad or fake reviews.">
        <div className="flex w-full gap-1 rounded-full bg-black/5 p-1 sm:w-fit">
          {([['product', 'Product & seller', productReviews.length], ['website', 'Website', website.length]] as const).map(([key, text, n]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
              className={`flex-1 rounded-full px-5 py-2 text-sm font-semibold transition sm:flex-none ${tab === key ? 'bg-[#0D3B2E] text-[#22C55E]' : 'text-[#5A6B62] hover:text-[#151D19]'}`}>
              {text} ({n})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <Stat label="Average rating" value={`${average} ★`} accent />
          <Stat label="Total reviews" value={reviews.length} />
          <Stat label="Hidden" value={reviews.filter((r) => r.is_hidden).length} />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {reviews.length === 0 && (
            <Card className="col-span-full p-12 text-center text-[#5A6B62]">No reviews yet.</Card>
          )}
          {reviews.map((r) => (
            <Card key={`${tab}-${r.id}`} className={`space-y-3 p-5 ${r.is_hidden ? 'opacity-60' : ''}`}>
              <div className="flex items-center justify-between">
                <Stars n={r.rating} />
                {r.is_hidden ? <Badge tone="gray">Hidden</Badge> : <Badge tone="green">Visible</Badge>}
              </div>
              {tab === 'product' && <p className="text-sm font-semibold text-[#151D19]">{r.product ?? 'Deleted product'} · {r.seller ?? 'Seller'}</p>}
              <p className="text-sm text-[#151D19]/80">{r.comment}</p>
              <p className="text-xs text-[#5A6B62]">
                {r.reviewer ?? 'User'} · {date(r.created_at)}
              </p>
              <div className="flex gap-4 text-xs font-medium">
                <button onClick={() => post(`${base}/${r.id}/toggle`)} className="text-[#0D3B2E] hover:underline">
                  {r.is_hidden ? 'Show' : 'Hide'}
                </button>
                <button onClick={async () => (await confirmAsk({ title: 'Delete this review?', action: 'Delete', danger: true })) && router.delete(`${base}/${r.id}`, { preserveScroll: true })}
                  className="text-red-600 hover:underline">Delete</button>
              </div>
            </Card>
          ))}
        </div>
      </Page>
    </>
  );
}
