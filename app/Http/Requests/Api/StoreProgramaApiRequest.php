<?php

namespace App\Http\Requests\Api;

use App\Http\Requests\StoreProgramaRequest;

/**
 * Crear un programa por la API: mismas reglas que la pantalla Blade (datos
 * del programa y, opcionalmente, su lista ordenada de modulos).
 */
class StoreProgramaApiRequest extends StoreProgramaRequest
{
    /** El acceso lo decide la ruta con 'permiso:catalogo.gestionar'. */
    public function authorize(): bool
    {
        return true;
    }
}
