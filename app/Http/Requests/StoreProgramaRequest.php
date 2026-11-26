<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreProgramaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->esAdministrador() ?? false;
    }

    public function rules(): array
    {
        return [
            // RN 2.1: el codigo de programa es unico.
            'codigo' => ['required', 'string', 'max:50', 'unique:programas,codigo'],
            'nombre' => ['required', 'string', 'max:255'],
            'descripcion' => ['nullable', 'string'],
            // Opcional: la pantalla ya no lo pide, se deduce de la lista de modulos.
            'cantidad_modulos' => ['nullable', 'integer', 'min:1', 'max:50'],
            'precio_contado' => ['required', 'numeric', 'min:0'],
            // Modulos armados en la misma pantalla, en orden: cada elemento es
            // un modulo existente (id) o uno nuevo (codigo, nombre, horas, precio).
            'modulos_enviados' => ['nullable', 'boolean'],
            'modulos' => ['nullable', 'array', 'max:50'],
            'modulos.*.id' => ['nullable', 'integer', 'distinct', 'exists:modulos,id'],
            'modulos.*.codigo' => ['nullable', 'required_without:modulos.*.id', 'string', 'max:50', 'distinct:ignore_case', 'unique:modulos,codigo'],
            'modulos.*.nombre' => ['nullable', 'required_without:modulos.*.id', 'string', 'max:255'],
            'modulos.*.horas' => ['nullable', 'required_without:modulos.*.id', 'integer', 'min:1'],
            'modulos.*.precio' => ['nullable', 'required_without:modulos.*.id', 'numeric', 'min:0'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $modulos = collect($this->input('modulos', []))
            ->filter(fn (mixed $modulo) => is_array($modulo))
            ->map(function (array $modulo) {
                if (filled($modulo['codigo'] ?? null)) {
                    $modulo['codigo'] = strtoupper(trim((string) $modulo['codigo']));
                }

                return $modulo;
            })
            ->values()
            ->all();

        $this->merge([
            'codigo' => strtoupper(trim((string) $this->input('codigo'))),
            'modulos' => $modulos,
        ]);
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'modulos.*.id' => 'módulo',
            'modulos.*.codigo' => 'código del módulo',
            'modulos.*.nombre' => 'nombre del módulo',
            'modulos.*.horas' => 'horas del módulo',
            'modulos.*.precio' => 'precio del módulo',
        ];
    }

    public function messages(): array
    {
        return [
            'codigo.required' => 'El código del programa es obligatorio.',
            'codigo.unique' => 'Ya existe un programa con ese código.',
            'nombre.required' => 'El nombre del programa es obligatorio.',
            'cantidad_modulos.required' => 'Indica de cuántos módulos consta el programa.',
            'cantidad_modulos.min' => 'El programa debe tener al menos 1 módulo.',
            'precio_contado.required' => 'El precio al contado es obligatorio.',
            'precio_contado.min' => 'El precio no puede ser negativo.',
            'modulos.*.id.distinct' => 'Hay un módulo repetido en la lista.',
            'modulos.*.id.exists' => 'Uno de los módulos elegidos ya no existe.',
            'modulos.*.codigo.required_without' => 'A un módulo nuevo le falta el código.',
            'modulos.*.codigo.distinct' => 'Dos módulos nuevos tienen el mismo código (:input).',
            'modulos.*.codigo.unique' => 'Ya existe un módulo con el código :input. Elígelo de la lista de existentes.',
            'modulos.*.nombre.required_without' => 'A un módulo nuevo le falta el nombre.',
            'modulos.*.horas.required_without' => 'A un módulo nuevo le faltan las horas.',
            'modulos.*.horas.min' => 'Las horas de un módulo deben ser mayores que cero.',
            'modulos.*.precio.required_without' => 'A un módulo nuevo le falta el precio.',
            'modulos.*.precio.min' => 'El precio de un módulo no puede ser negativo.',
        ];
    }
}
