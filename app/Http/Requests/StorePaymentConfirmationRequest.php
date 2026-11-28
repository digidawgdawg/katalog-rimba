<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class StorePaymentConfirmationRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        Gate::authorize('view', $this->route('order'));

        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'sender_name' => ['required', 'string', 'max:100'],
            'transferred_at' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
            'proof' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'extensions:jpg,jpeg,png,webp', 'max:5120', 'dimensions:max_width=6000,max_height=6000'],
        ];
    }

    public function messages(): array
    {
        return [
            'sender_name.required' => 'Isi nama pemilik rekening pengirim.',
            'transferred_at.required' => 'Pilih tanggal transfer.',
            'transferred_at.before_or_equal' => 'Tanggal transfer tidak boleh setelah hari ini.',
            'proof.required' => 'Unggah bukti transfer agar admin dapat memeriksa pembayaran.',
            'proof.image' => 'Bukti transfer harus berupa gambar JPG, PNG, atau WebP.',
            'proof.mimes' => 'Gunakan gambar JPG, PNG, atau WebP.',
            'proof.extensions' => 'Gunakan file berakhiran JPG, JPEG, PNG, atau WebP.',
            'proof.max' => 'Ukuran bukti transfer maksimal 5 MB.',
            'proof.dimensions' => 'Lebar dan tinggi bukti transfer maksimal 6000 piksel.',
        ];
    }
}
