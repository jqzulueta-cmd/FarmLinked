<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Report;
use App\Models\User;
use App\Support\Sellers;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ReportAdminController extends Controller
{
    public function index()
    {
        return Inertia::render('admin/reports', [
            'reports' => Report::with(['reporter:id,name', 'user:id,name,suspended_at', 'product:id,name,status'])->latest()->limit(200)->get()->map(fn (Report $r) => [
                'id' => $r->id,
                'reporter' => $r->reporter?->name,
                'user_id' => $r->user_id,
                'user' => $r->user?->name,
                'suspended' => (bool) $r->user?->suspended_at,
                'product' => $r->product ? ['id' => $r->product->id, 'name' => $r->product->name, 'status' => $r->product->status] : null,
                'reason' => Report::REASONS[$r->reason] ?? $r->reason,
                'details' => $r->details,
                'status' => $r->status,
                'admin_note' => $r->admin_note,
                'when' => $r->created_at->diffForHumans(),
            ]),
        ]);
    }

    /* warn = the user sees a warning; hide = the listing is removed from the shop; suspend = the user cannot sign in; dismiss = no action */
    public function act(Request $request, Report $report)
    {
        abort_unless($report->status === 'open', 422, 'This report was already handled.');

        $data = $request->validate([
            'action' => ['required', 'in:warn,hide,suspend,dismiss'],
            'note' => ['nullable', 'string', 'max:1000'],
        ]);
        abort_if($data['action'] === 'hide' && ! $report->product_id, 422, 'This report is not about a listing.');
        abort_if($data['action'] === 'suspend' && $report->user?->role === 'admin', 422, 'Admins cannot be suspended.');

        DB::transaction(function () use ($report, $data) {
            match ($data['action']) {
                'hide' => $report->product->update(['status' => 'removed']), // seller cannot switch it back on
                'suspend' => $this->suspendUser($report->user),
                default => null,
            };
            $status = ['warn' => 'warned', 'hide' => 'hidden', 'suspend' => 'suspended', 'dismiss' => 'dismissed'][$data['action']];
            $report->update(['status' => $status, 'admin_note' => $data['note'] ?? null, 'handled_at' => now()]);
        });

        return back();
    }

    /* Lift (or apply) a suspension from the Users page */
    public function suspend(User $user)
    {
        abort_if($user->role === 'admin', 422, 'Admins cannot be suspended.');
        $user->suspended_at ? $user->forceFill(['suspended_at' => null])->save() : $this->suspendUser($user);

        return back();
    }

    // a suspended seller cannot fill orders, so their listings go down and unaccepted orders are refunded
    private function suspendUser(User $user): void
    {
        $user->forceFill(['suspended_at' => now()])->save();
        Sellers::shutDown($user->id, request()->user()->id, 'Seller account suspended by FarmLinked');
    }
}
