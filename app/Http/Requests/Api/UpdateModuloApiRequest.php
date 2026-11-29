<?php

namespace App\Http\Requests\Api;

use App\Http\Requests\UpdateModuloRequest;

class UpdateModuloApiRequest extends UpdateModuloRequest
{
    /** El acceso lo decide la ruta con 'permiso:catalogo.gestionar'. */
    public function authorize(): bool
    {
        return true;
    }

    public function messages(): array
    {
        return [
            ...parent::messages(),
            'horas.required' => 'Las horas son obligatorias.',
            'precio.required' => 'El precio es obligatorio.',
        ];
    }
}
