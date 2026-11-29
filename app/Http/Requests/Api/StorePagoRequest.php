<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Pago unico: por un concepto libre (concepto + monto) o por una matricula.
 * Que el metodo y la matricula sean del usuario lo revisa el controlador.
 */
class StorePagoRequest extends FormRequest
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
            'metodo_pago_id' => ['required', 'integer'],
            'matricula_id' => ['nullable', 'integer'],
            'concepto' => ['nullable', 'required_without:matricula_id', 'string', 'max:150'],
            'monto' => ['nullable', 'required_without:matricula_id', 'numeric', 'decimal:0,2', 'min:1', 'max:999999.99'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'metodo_pago_id.required' => 'Elige un método de pago.',
            'metodo_pago_id.integer' => 'El método de pago no es válido.',
            'matricula_id.integer' => 'La matrícula no es válida.',
            'concepto.required_without' => 'Escribe el concepto del pago.',
            'concepto.max' => 'El concepto no puede superar los 150 caracteres.',
            'monto.required_without' => 'Escribe el monto a pagar.',
            'monto.numeric' => 'El monto debe ser un número.',
            'monto.decimal' => 'El monto admite como máximo 2 decimales.',
            'monto.min' => 'El monto mínimo es Bs 1.',
            'monto.max' => 'El monto es demasiado grande.',
        ];
    }
}
