<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

// Payments are no longer held: pay out anything that was still held under the old flow.
return new class extends Migration
{
    public function up(): void
    {
        foreach (DB::table('payouts')->where('status', 'holding')->get() as $p) {
            $ref = 'PAYOUT-' . strtoupper(Str::random(8));
            DB::table('payouts')->where('id', $p->id)->update(['status' => 'released', 'reference' => $ref, 'done_at' => now()]);
            DB::table('billing_logs')->insert([
                ['order_id' => $p->order_id, 'payout_id' => $p->id, 'event' => 'payout_released', 'amount' => $p->net, 'note' => $ref, 'created_at' => now()],
                ['order_id' => $p->order_id, 'payout_id' => $p->id, 'event' => 'commission_earned', 'amount' => $p->commission, 'note' => null, 'created_at' => now()],
            ]);
        }
    }

    public function down(): void
    {
        // data move only
    }
};
