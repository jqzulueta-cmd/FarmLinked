<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class OnboardingController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'name'    => 'required|string|max:255',
            'phone'   => 'nullable|digits:11',
            'address' => 'nullable|string|max:500',
            'terms'   => 'accepted',
        ]);

        unset($data['terms']);
        $data['terms_accepted_at'] = now();

        $request->user()->update($data);

        return back();
    }
}