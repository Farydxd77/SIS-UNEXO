<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

/**
 * "Mi cuenta": el usuario solo puede cambiar su telefono. Nombre, documento
 * y correo son datos oficiales que solo edita el administrador.
 */
class ActualizarTelefonoCuentaRequest extends FormRequest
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
            'telefono' => ['required', 'string', 'max:30', 'regex:/^[0-9+()\-\s]+$/'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'telefono.required' => 'El teléfono es obligatorio.',
            'telefono.string' => 'El teléfono debe ser un texto.',
            'telefono.max' => 'El teléfono no puede superar los 30 caracteres.',
            'telefono.regex' => 'El teléfono solo admite números, espacios y los signos + - ( ).',
        ];
    }
}
