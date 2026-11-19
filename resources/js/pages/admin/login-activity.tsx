import { Head } from '@inertiajs/react';
import { Badge, Page, Stat, Table } from '@/components/admin-ui';

export default function LoginActivity({ logs }: { logs: any[] }) {
  const failed = logs.filter((l) => l.status === 'failed').length;
  return (
    <>
      <Head title="Login Activity" />
      <Page title="Login Activity" subtitle="Latest 100 sign-in attempts.">
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <Stat label="Attempts" value={logs.length} />
          <Stat label="Successful" value={logs.length - failed} />
          <Stat label="Failed" value={failed} accent={failed > 0} />
        </div>
        <Table head={['User', 'IP address', 'Device', 'Status', 'When']} rows={logs.length} empty="No login activity yet.">
          {logs.map((l) => (
            <tr key={l.id} className="hover:bg-black/[0.03]">
              <td className="px-5 py-4">
                <p className="font-medium text-[#151D19]">{l.name ?? 'Unknown'}</p>
                <p className="text-xs text-[#5A6B62]">{l.email}</p>
              </td>
              <td className="px-5 py-4 text-[#5A6B62]">{l.ip_address}</td>
              <td className="max-w-[260px] truncate px-5 py-4 text-[#5A6B62]" title={l.user_agent}>{l.user_agent}</td>
              <td className="px-5 py-4"><Badge tone={l.status === 'failed' ? 'red' : 'green'}>{l.status}</Badge></td>
              <td className="px-5 py-4 text-[#5A6B62]">{new Date(l.created_at).toLocaleString('en-PH')}</td>
            </tr>
          ))}
        </Table>
      </Page>
    </>
  );
}
