<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class StoreCustomerReviewRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        Gate::authorize('review', $this->route('invitation'));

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
            'display_name' => ['required', 'string', 'max:100'],
            'rating' => ['required', 'integer', 'between:1,5'],
            'text' => ['required', 'string', 'min:10', 'max:1000'],
            'consent' => ['accepted'],
        ];
    }

    public function messages(): array
    {
        return [
            'display_name.required' => 'Isi nama yang boleh ditampilkan bersama ulasan.',
            'display_name.max' => 'Nama tampil maksimal 100 karakter.',
            'rating.required' => 'Pilih penilaian 1 sampai 5 bintang.',
            'rating.integer' => 'Pilih jumlah bintang yang valid.',
            'rating.between' => 'Penilaian harus antara 1 dan 5 bintang.',
            'text.required' => 'Tulis pengalaman Anda menggunakan Rimba.',
            'text.min' => 'Ulasan minimal 10 karakter.',
            'text.max' => 'Ulasan maksimal 1000 karakter.',
            'consent.accepted' => 'Persetujuan diperlukan agar nama dan ulasan dapat ditampilkan di beranda.',
        ];
    }
}
