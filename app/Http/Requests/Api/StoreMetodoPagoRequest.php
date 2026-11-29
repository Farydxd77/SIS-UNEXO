<?php

namespace App\Http\Requests\Api;

use App\Enums\TipoMetodoPago;
use App\Services\PasarelaPagoSimulada;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Registro de un metodo de pago. El numero y el CVV solo se validan:
 * nunca se guardan (ver MetodoPagoController::store).
 */
class StoreMetodoPagoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->filled('numero')) {
            $this->merge(['numero' => PasarelaPagoSimulada::normalizarNumero((string) $this->input('numero'))]);
        }
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $esTarjeta = 'required_if:tipo,'.TipoMetodoPago::Tarjeta->value;

        return [
            'tipo' => ['required', Rule::enum(TipoMetodoPago::class)],
            'alias' => ['nullable', 'required_unless:tipo,'.TipoMetodoPago::Tarjeta->value, 'string', 'max:60'],
            'numero' => ['nullable', $esTarjeta, 'string', 'regex:/^\d{12,19}$/'],
            'cvv' => ['nullable', $esTarjeta, 'string', 'regex:/^\d{3,4}$/'],
            'titular' => ['nullable', $esTarjeta, 'string', 'max:120'],
            'mes_vencimiento' => ['nullable', $esTarjeta, 'integer', 'between:1,12'],
            'anio_vencimiento' => ['nullable', $esTarjeta, 'integer', 'between:'.now()->year.','.(now()->year + 20)],
            'predeterminado' => ['nullable', 'boolean'],
        ];
    }

    /**
     * Reglas que dependen de varios campos: Luhn, marca, largo del CVV y vencimiento.
     *
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($this->input('tipo') !== TipoMetodoPago::Tarjeta->value || $validator->errors()->isNotEmpty()) {
                    return;
                }

                $pasarela = app(PasarelaPagoSimulada::class);
                $numero = (string) $this->input('numero');

                if (! $pasarela->numeroValido($numero)) {
                    $validator->errors()->add('numero', 'El número de tarjeta no es válido.');

                    return;
                }

                $marca = $pasarela->marcaDeTarjeta($numero);
                if ($marca === null) {
                    $validator->errors()->add('numero', 'Solo se aceptan tarjetas Visa, Mastercard o American Express.');

                    return;
                }

                $largoCvv = $marca === PasarelaPagoSimulada::MARCA_AMEX ? 4 : 3;
                if (strlen((string) $this->input('cvv')) !== $largoCvv) {
                    $validator->errors()->add('cvv', "El CVV debe tener {$largoCvv} dígitos para esta tarjeta.");
                }

                if (! $pasarela->vencimientoVigente((int) $this->input('mes_vencimiento'), (int) $this->input('anio_vencimiento'))) {
                    $validator->errors()->add('mes_vencimiento', 'La tarjeta está vencida.');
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
            'tipo.required' => 'Elige el tipo de método de pago.',
            'tipo.enum' => 'El tipo de método de pago no es válido.',
            'alias.required_unless' => 'Escribe un nombre para identificar este método.',
            'alias.max' => 'El nombre no puede superar los 60 caracteres.',
            'numero.required_if' => 'El número de tarjeta es obligatorio.',
            'numero.regex' => 'El número de tarjeta debe tener entre 12 y 19 dígitos.',
            'cvv.required_if' => 'El CVV es obligatorio.',
            'cvv.regex' => 'El CVV debe tener 3 o 4 dígitos.',
            'titular.required_if' => 'El nombre del titular es obligatorio.',
            'titular.max' => 'El nombre del titular no puede superar los 120 caracteres.',
            'mes_vencimiento.required_if' => 'El mes de vencimiento es obligatorio.',
            'mes_vencimiento.integer' => 'El mes de vencimiento no es válido.',
            'mes_vencimiento.between' => 'El mes de vencimiento debe estar entre 1 y 12.',
            'anio_vencimiento.required_if' => 'El año de vencimiento es obligatorio.',
            'anio_vencimiento.integer' => 'El año de vencimiento no es válido.',
            'anio_vencimiento.between' => 'El año de vencimiento no es válido o la tarjeta está vencida.',
            'predeterminado.boolean' => 'El valor de "predeterminado" no es válido.',
        ];
    }
}
