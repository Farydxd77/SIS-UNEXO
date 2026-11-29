<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Fila de la matriz de acceso: los permisos que tendra un rol.
 */
class SincronizarPermisosRequest extends FormRequest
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
            // 'present' permite enviar [] para dejar al rol sin permisos.
            'permisos' => ['present', 'array'],
            'permisos.*' => ['integer', 'distinct', 'exists:permisos,id'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'permisos.present' => 'Debes enviar la lista de permisos del rol.',
            'permisos.array' => 'La lista de permisos no es válida.',
            'permisos.*.integer' => 'Uno de los permisos no es válido.',
            'permisos.*.distinct' => 'Hay permisos repetidos.',
            'permisos.*.exists' => 'Uno de los permisos seleccionados no existe.',
        ];
    }
}
