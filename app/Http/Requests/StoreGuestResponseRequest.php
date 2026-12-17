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
        $isWish = $this->input('attendance') === 'wish';

        return [
            'name' => ['required', 'string', 'max:100'],
            'attendance' => ['required', 'in:yes,no,maybe,wish'],
            'guests' => ['required', 'integer', $isWish ? 'in:0' : 'between:1,10'],
            'message' => [$isWish ? 'required' : 'nullable', 'string', $isWish ? 'max:500' : 'max:1000'],
        ];
    }

    /** @return list<\Closure> */
    public function after(): array
    {
        return [function (Validator $validator): void {
            $invitation = $this->route('invitation');
            if ($this->input('attendance') === 'wish') {
                if (! $invitation->acceptsWishes()) {
                    $validator->errors()->add('message', 'Ucapan tamu tidak tersedia.');
                }
            } elseif (! $invitation->acceptsRsvp()) {
                $validator->errors()->add('attendance', 'Konfirmasi kehadiran sudah ditutup.');
            }
        }];
    }
}
