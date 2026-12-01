<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\User;
use App\Support\Sellers;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class FarmersController extends Controller
{
    public function index(Request $request)
    {
        // Approved sellers have role = farmer. Leave out the logged-in user (we show the OTHER farmers).
        $farmers = User::where('role', 'farmer')
            ->where('id', '!=', $request->user()->id)
            ->orderBy('name')
            ->get();

        // What each farmer sells (their product names are shown as "crops")
        $productsByFarmer = Product::whereIn('user_id', $farmers->pluck('id'))
            ->get(['user_id', 'name'])
            ->groupBy('user_id');

        $stats = Sellers::stats($farmers->pluck('id'));
        $following = DB::table('follows')->where('user_id', $request->user()->id)->pluck('farmer_id')->all();

        return Inertia::render('farmers', [
            'farmers' => $farmers->map(function ($user) use ($productsByFarmer, $stats, $following) {
                $names = $productsByFarmer->get($user->id, collect())->pluck('name')->unique()->values();

                return [
                    'id' => $user->id,
                    'rating' => $stats[$user->id]['rating'] ?? null,
                    'reviews' => $stats[$user->id]['reviews'] ?? 0,
                    'top_seller' => $stats[$user->id]['top'] ?? false,
                    'following' => in_array($user->id, $following),
                    'name' => $user->name,
                    'photo' => $user->avatar,
                    'place' => $user->address ?: 'Location not shared',
                    'crops' => $names->take(8)->all(),
                    'products' => $names->count(),
                ];
            })->values(),
        ]);
    }
}