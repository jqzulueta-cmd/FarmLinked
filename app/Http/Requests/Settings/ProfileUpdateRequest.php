<?php

namespace App\Http\Requests\Settings;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProfileUpdateRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],

            'email' => [
                'required',
                'string',
                'lowercase',
                'email',
                'max:255',
                Rule::unique(User::class)->ignore($this->user()->id),
            ],

            // saved delivery details; 'sometimes' keeps them as they are when a form does not send them
            'phone' => ['sometimes', 'nullable', 'digits:11'],
            'address' => ['sometimes', 'nullable', 'string', 'max:500'],
            'landmark' => ['sometimes', 'nullable', 'string', 'max:150'],
            'address_lat' => ['sometimes', 'nullable', 'numeric', 'between:-90,90'],
            'address_lng' => ['sometimes', 'nullable', 'numeric', 'between:-180,180'],
            'email_order_updates' => ['sometimes', 'boolean'],
        ];
    }
}
