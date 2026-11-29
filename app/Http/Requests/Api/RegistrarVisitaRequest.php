<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

class RegistrarVisitaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'ruta' => ['required', 'string', 'max:255', 'starts_with:/'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'ruta.required' => 'La ruta de la página es obligatoria.',
            'ruta.max' => 'La ruta no puede superar los 255 caracteres.',
            'ruta.starts_with' => 'La ruta debe empezar con "/".',
        ];
    }
}
