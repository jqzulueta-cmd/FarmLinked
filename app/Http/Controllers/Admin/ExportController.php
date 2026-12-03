<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payout;
use App\Models\User;
use App\Support\Notify;

/** CSV downloads for the admin (opens in Excel or Google Sheets). */
class ExportController extends Controller
{
    public function __invoke(string $what)
    {
        [$head, $rows] = match ($what) {
            'orders' => [
                ['Order', 'Placed', 'Buyer', 'Buyer email', 'Status', 'Payment', 'Payment status', 'Fulfillment', 'Total (PHP)', 'Total kg'],
                fn () => Order::with('user:id,name,email')->orderBy('id')->lazyById(200)->map(fn (Order $o) => [
                    Notify::number($o->id), $o->created_at, $o->user?->name, $o->user?->email, $o->status, $o->payment_method, $o->payment_status, $o->fulfillment, $o->total, $o->total_kg,
                ]),
            ],
            'payouts' => [
                ['Order', 'Seller', 'Sale (PHP)', 'Commission (PHP)', 'Seller net (PHP)', 'Money status', 'Paid', 'Order status', 'Settled'],
                fn () => Payout::with('seller:id,name')->orderBy('id')->lazyById(200)->map(fn (Payout $p) => [
                    Notify::number($p->order_id), $p->seller?->name, $p->gross, $p->commission, $p->net, $p->status, $p->mode === 'release' ? 'online' : 'cash', $p->fulfillment_status, $p->done_at,
                ]),
            ],
            'users' => [
                ['ID', 'Name', 'Email', 'Role', 'Seller status', 'Joined', 'Suspended'],
                fn () => User::orderBy('id')->lazyById(200)->map(fn (User $u) => [
                    $u->id, $u->name, $u->email, $u->role, $u->seller_status, $u->created_at, $u->suspended_at ? 'yes' : 'no',
                ]),
            ],
            default => abort(404),
        };

        return response()->streamDownload(function () use ($head, $rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // BOM: Excel then reads names with ñ correctly
            fputcsv($out, $head);
            foreach ($rows() as $row) {
                fputcsv($out, array_map([self::class, 'cell'], $row));
            }
            fclose($out);
        }, "farmlinked-{$what}-" . now()->format('Y-m-d') . '.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Names and emails come from users: a leading = + - @ would run as a formula in Excel, so it is made plain text. */
    public static function cell($value): string
    {
        $value = (string) $value;

        return preg_match('/^[=+\-@\t\r]/', $value) ? "'" . $value : $value;
    }
}
