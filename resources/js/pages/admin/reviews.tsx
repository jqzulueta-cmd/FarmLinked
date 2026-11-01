import { Head, router } from '@inertiajs/react';
import { Badge, Card, Page, Stat, date } from '@/components/admin-ui';

const Stars = ({ n }: { n: number }) => (
  <span className="text-amber-500">{'★'.repeat(n)}<span className="text-black/15">{'★'.repeat(5 - n)}</span></span>
);

export default function Reviews({ reviews, average }: { reviews: any[]; average: number }) {
  const post = (url: string) => router.post(url, {}, { preserveScroll: true });

  return (
    <>
      <Head title="Reviews" />
      <Page title="Reviews" subtitle="What buyers say about farmers.">
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <Stat label="Average rating" value={`${average} ★`} accent />
          <Stat label="Total reviews" value={reviews.length} />
          <Stat label="Hidden" value={reviews.filter((r) => r.is_hidden).length} />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {reviews.length === 0 && (
            <Card className="col-span-full p-12 text-center text-[#727E6E]">No reviews yet.</Card>
          )}
          {reviews.map((r) => (
            <Card key={r.id} className={`space-y-3 p-5 ${r.is_hidden ? 'opacity-60' : ''}`}>
              <div className="flex items-center justify-between">
                <Stars n={r.rating} />
                {r.is_hidden ? <Badge tone="gray">Hidden</Badge> : <Badge tone="green">Visible</Badge>}
              </div>
              <p className="text-sm text-[#111]/80">{r.comment}</p>
              <p className="text-xs text-[#727E6E]">
                {r.reviewer ?? 'Unknown'} → <span className="text-[#111]">{r.farmer ?? 'Unknown'}</span> · {date(r.created_at)}
              </p>
              <div className="flex gap-4 text-xs font-medium">
                <button onClick={() => post(`/admin/reviews/${r.id}/toggle`)} className="text-[#004839] hover:underline">
                  {r.is_hidden ? 'Show' : 'Hide'}
                </button>
                <button onClick={() => confirm('Delete this review?') && router.delete(`/admin/reviews/${r.id}`, { preserveScroll: true })}
                  className="text-red-600 hover:underline">Delete</button>
              </div>
            </Card>
          ))}
        </div>
      </Page>
    </>
  );
}
