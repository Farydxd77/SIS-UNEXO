<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Texto de la busqueda global: GET /api/v1/buscar?q=
 */
class BuscarApiRequest extends FormRequest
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
            'q' => ['required', 'string', 'min:2', 'max:100'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'q.required' => 'Escribe algo para buscar.',
            'q.string' => 'La búsqueda debe ser un texto.',
            'q.min' => 'Escribe al menos 2 caracteres para buscar.',
            'q.max' => 'La búsqueda no puede superar los 100 caracteres.',
        ];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('q'))) {
            $this->merge(['q' => trim($this->input('q'))]);
        }
    }
}
