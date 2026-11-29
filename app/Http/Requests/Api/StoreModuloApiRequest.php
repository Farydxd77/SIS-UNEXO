<?php

namespace App\Http\Requests\Api;

use App\Http\Requests\StoreModuloRequest;

/**
 * Crear un modulo por la API. Con programa_id se agrega al final de ese programa.
 */
class StoreModuloApiRequest extends StoreModuloRequest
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
            'programa_id.exists' => 'El programa elegido no existe.',
        ];
    }
}
