<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasVerifiedEmail() ?? false;
    }

    public function rules(): array
    {
        return [
            'plan_id' => ['required', 'integer', Rule::exists('plans', 'id')->where('is_active', true)],
            'theme_id' => ['required', 'integer', Rule::exists('themes', 'id')->where('is_active', true)],
            'bride' => ['required', 'string', 'max:100'],
            'groom' => ['required', 'string', 'max:100'],
            'title' => ['required', 'string', 'max:150'],
            'slug' => ['required', 'string', 'max:80', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::notIn(['admin', 'login', 'register', 'checkout', 'dashboard', 'preview', 'katalog', 'api', 'storage']), 'unique:invitations,slug'],
            'date_undetermined' => ['nullable', 'boolean'],
            'date' => ['exclude_if:date_undetermined,1', 'required_unless:date_undetermined,1', 'date_format:Y-m-d', 'after_or_equal:today'],
            'whatsapp' => ['required', 'string', 'regex:/^\+?[0-9]{9,16}$/'],
        ];
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return [
            'plan_id' => __('Paket pilihan'), 'theme_id' => __('Tema pilihan'),
            'bride' => __('Nama mempelai wanita'), 'groom' => __('Nama mempelai pria'),
            'title' => __('Judul undangan'), 'slug' => __('Link undangan'),
            'date' => __('Tanggal pernikahan'), 'whatsapp' => __('Nomor WhatsApp'),
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'required' => __('Kolom :attribute wajib diisi.'),
            'max' => __('Kolom :attribute maksimal :max karakter.'),
            'string' => __('Kolom :attribute harus berupa teks.'),
            'plan_id.exists' => __('Paket yang dipilih tidak tersedia. Silakan pilih paket lain.'),
            'theme_id.exists' => __('Tema yang dipilih tidak tersedia. Silakan pilih tema lain.'),
            'slug.regex' => __('Gunakan huruf kecil, angka, dan tanda hubung untuk link undangan.'),
            'slug.unique' => __('Link sudah digunakan. Pilih link undangan lain.'),
            'slug.not_in' => __('Link ini tidak dapat digunakan. Pilih link undangan lain.'),
            'date.required_unless' => __('Pilih tanggal pernikahan atau tandai tanggal belum ditentukan.'),
            'date.date_format' => __('Gunakan tanggal pernikahan yang valid.'),
            'date.after_or_equal' => __('Tanggal pernikahan tidak boleh sebelum hari ini.'),
            'whatsapp.regex' => __('Gunakan nomor WhatsApp yang valid, misalnya 6281234567890.'),
        ];
    }
}
