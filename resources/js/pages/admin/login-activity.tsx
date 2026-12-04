import { Head } from '@inertiajs/react';
import { Badge, Page, Stat, Table } from '@/components/admin-ui';

type Log = { id: number; name: string | null; email: string | null; note: string | null; ip_address: string | null; user_agent: string | null; status: string; created_at: string };

export default function LoginActivity({ logs }: { logs: Log[] }) {
  const failed = logs.filter((l) => l.status === 'failed').length;
  const ok = logs.filter((l) => l.status === 'success').length;
  const tone = (s: string) => (s === 'failed' ? 'red' : s === 'deleted' ? 'amber' : 'green');
  return (
    <>
      <Head title="Login Activity" />
      <Page title="Login Activity" subtitle="Latest 100 sign-in attempts and account deletions.">
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <Stat label="Attempts" value={ok + failed} />
          <Stat label="Successful" value={ok} />
          <Stat label="Failed" value={failed} accent={failed > 0} />
        </div>
        <Table head={['User', 'IP address', 'Device', 'Status', 'When']} rows={logs.length} empty="No login activity yet.">
          {logs.map((l) => (
            <tr key={l.id} className="hover:bg-black/[0.03]">
              <td className="px-5 py-4">
                <p className="font-medium text-[#151D19]">{l.status === 'deleted' ? l.note : (l.name ?? 'Unknown')}</p>
                <p className="text-xs text-[#5A6B62]">{l.status === 'deleted' ? 'Deleted their account' : l.email}</p>
              </td>
              <td className="px-5 py-4 text-[#5A6B62]">{l.ip_address}</td>
              <td className="max-w-[260px] truncate px-5 py-4 text-[#5A6B62]" title={l.user_agent ?? undefined}>{l.user_agent}</td>
              <td className="px-5 py-4"><Badge tone={tone(l.status)}>{l.status}</Badge></td>
              <td className="px-5 py-4 text-[#5A6B62]">{new Date(l.created_at).toLocaleString('en-PH')}</td>
            </tr>
          ))}
        </Table>
      </Page>
    </>
  );
}
