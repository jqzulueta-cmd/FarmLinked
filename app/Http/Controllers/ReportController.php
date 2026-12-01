<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Report;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ReportController extends Controller
{
    /* Anyone signed in can report a listing (product_id) or a user (user_id). */
    public function store(Request $request)
    {
        $data = $request->validate([
            'product_id' => ['nullable', 'integer', 'exists:products,id'],
            'user_id' => ['required_without:product_id', 'nullable', 'integer', 'exists:users,id'],
            'reason' => ['required', Rule::in(array_keys(Report::REASONS))],
            'details' => ['nullable', 'string', 'max:1000'],
        ]);

        // a listing report always targets the listing's real owner, whatever the form sent
        if (! empty($data['product_id'])) {
            $data['user_id'] = Product::whereKey($data['product_id'])->value('user_id');
        }

        $me = $request->user()->id;
        abort_if((int) $data['user_id'] === $me, 422, 'You cannot report yourself.');

        $open = Report::where(['reporter_id' => $me, 'user_id' => $data['user_id'], 'product_id' => $data['product_id'] ?? null, 'status' => 'open'])->exists();
        if (! $open) {
            Report::create($data + ['reporter_id' => $me]);
        }

        return back()->with('success', 'Thanks. FarmLinked will review your report.');
    }
}
