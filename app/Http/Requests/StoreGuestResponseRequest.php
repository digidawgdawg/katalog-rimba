<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreGuestResponseRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        abort_unless($this->route('invitation')->isPublic(), 404);

        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'attendance' => ['required', 'in:yes,no,maybe'],
            'guests' => ['required', 'integer', 'between:1,10'],
            'message' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /** @return list<\Closure> */
    public function after(): array
    {
        return [function (Validator $validator): void {
            if ($this->route('invitation')->rsvpIsClosed()) {
                $validator->errors()->add('attendance', 'Konfirmasi kehadiran sudah ditutup.');
            }
        }];
    }
}
