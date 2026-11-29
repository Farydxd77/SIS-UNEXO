<?php

namespace App\Http\Requests\Api;

use Illuminate\Support\Arr;

/**
 * Estructura del programa: la lista ordenada de modulos. Cada elemento es un
 * modulo existente ({id}) o uno nuevo ({codigo, nombre, horas, precio}).
 */
class EstructuraProgramaApiRequest extends StoreProgramaApiRequest
{
    public function rules(): array
    {
        return [
            ...Arr::where(parent::rules(), fn (array $reglas, string $campo) => str_starts_with($campo, 'modulos.')),
            'modulos' => ['present', 'array', 'max:50'],
        ];
    }

    protected function prepareForValidation(): void
    {
        parent::prepareForValidation();

        $this->offsetUnset('codigo');
    }

    public function messages(): array
    {
        return [
            ...parent::messages(),
            'modulos.present' => 'Envía la lista de módulos del programa.',
            'modulos.array' => 'La lista de módulos no es válida.',
            'modulos.max' => 'Un programa no puede tener más de 50 módulos.',
        ];
    }
}
