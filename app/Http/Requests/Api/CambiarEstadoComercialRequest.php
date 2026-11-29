<?php

namespace App\Http\Requests\Api;

use App\Enums\EstadoComercial;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Estado comercial destino de un programa o modulo (borrador, abierto, cerrado).
 */
class CambiarEstadoComercialRequest extends FormRequest
{
    /** El acceso lo decide la ruta con 'permiso:catalogo.gestionar'. */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'estado_comercial' => ['required', 'string', Rule::enum(EstadoComercial::class)],
        ];
    }

    public function messages(): array
    {
        return [
            'estado_comercial.required' => 'Indica el nuevo estado.',
            'estado_comercial.enum' => 'Estado no válido.',
        ];
    }

    public function destino(): EstadoComercial
    {
        return EstadoComercial::from($this->validated('estado_comercial'));
    }
}
