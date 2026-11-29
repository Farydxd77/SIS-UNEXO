<?php

namespace App\Http\Requests\Api;

use App\Http\Requests\UpdateProgramaRequest;

/**
 * Editar los datos del programa por la API. La lista de modulos se guarda
 * aparte, con PUT /programas/{programa}/modulos.
 */
class UpdateProgramaApiRequest extends UpdateProgramaRequest
{
    /** El acceso lo decide la ruta con 'permiso:catalogo.gestionar'. */
    public function authorize(): bool
    {
        return true;
    }
}
