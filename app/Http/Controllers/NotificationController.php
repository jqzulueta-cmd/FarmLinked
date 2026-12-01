<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /* Mark everything up to now (or up to one item's timestamp) as read. */
    public function read(Request $request)
    {
        $data = $request->validate(['at' => ['nullable', 'date']]);

        $request->user()->forceFill([
            'notifications_read_at' => $data['at'] ?? now(),
        ])->save();

        return back();
    }
}
