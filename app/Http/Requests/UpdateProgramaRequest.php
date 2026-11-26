<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

/**
 * Editar usa la misma pantalla que crear: mismas reglas (datos y modulos),
 * salvo que el codigo puede seguir siendo el del propio programa.
 */
class UpdateProgramaRequest extends StoreProgramaRequest
{
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'codigo' => [
                'required', 'string', 'max:50',
                Rule::unique('programas', 'codigo')->ignore($this->route('programa')),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            ...parent::messages(),
            'codigo.unique' => 'Ya existe otro programa con ese código.',
        ];
    }
}
