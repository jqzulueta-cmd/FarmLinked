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
            'landmark' => 'nullable|string|max:150',
            'address_lat' => 'nullable|numeric|between:-90,90|required_with:address_lng',
            'address_lng' => 'nullable|numeric|between:-180,180|required_with:address_lat',
            'terms'   => 'accepted',
        ]);

        unset($data['terms']);
        $data['terms_accepted_at'] = now();

        $request->user()->update($data);

        return back();
    }
}