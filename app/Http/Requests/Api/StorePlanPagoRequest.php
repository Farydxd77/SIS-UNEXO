<?php

namespace App\Http\Requests\Api;

use App\Models\Matricula;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Plan de pagos que el administrador crea para un estudiante.
 */
class StorePlanPagoRequest extends FormRequest
{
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
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'matricula_id' => ['nullable', 'integer', 'exists:matriculas,id'],
            'concepto' => ['required', 'string', 'max:150'],
            'monto_total' => ['required', 'numeric', 'decimal:0,2', 'min:1', 'max:999999.99'],
            'cantidad_cuotas' => ['required', 'integer', 'between:1,36'],
            'fecha_inicio' => ['required', 'date'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $usuario = User::find($this->integer('user_id'));
                if (! $usuario?->esEstudiante()) {
                    $validator->errors()->add('user_id', 'El usuario elegido no es un estudiante.');

                    return;
                }

                if ($this->filled('matricula_id')
                    && Matricula::whereKey($this->integer('matricula_id'))->value('user_id') !== $usuario->id) {
                    $validator->errors()->add('matricula_id', 'La matrícula no pertenece a este estudiante.');
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'user_id.required' => 'Elige el estudiante.',
            'user_id.exists' => 'El estudiante no existe.',
            'matricula_id.exists' => 'La matrícula no existe.',
            'concepto.required' => 'Escribe el concepto del plan.',
            'concepto.max' => 'El concepto no puede superar los 150 caracteres.',
            'monto_total.required' => 'Escribe el monto total.',
            'monto_total.numeric' => 'El monto total debe ser un número.',
            'monto_total.decimal' => 'El monto total admite como máximo 2 decimales.',
            'monto_total.min' => 'El monto total mínimo es Bs 1.',
            'monto_total.max' => 'El monto total es demasiado grande.',
            'cantidad_cuotas.required' => 'Indica la cantidad de cuotas.',
            'cantidad_cuotas.integer' => 'La cantidad de cuotas debe ser un número entero.',
            'cantidad_cuotas.between' => 'La cantidad de cuotas debe estar entre 1 y 36.',
            'fecha_inicio.required' => 'Indica la fecha de la primera cuota.',
            'fecha_inicio.date' => 'La fecha de la primera cuota no es válida.',
        ];
    }
}
