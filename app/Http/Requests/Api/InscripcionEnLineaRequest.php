<?php

namespace App\Http\Requests\Api;

use App\Services\PasarelaStripe;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * El estudiante elige que comprar en la oferta: un programa (cohorte) o un
 * modulo suelto (grupo). Sin Stripe, ademas, con que metodo guardado paga.
 */
class InscripcionEnLineaRequest extends FormRequest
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
            'tipo' => ['required', 'in:cohorte,grupo'],
            'id' => ['required', 'integer', Rule::exists($this->input('tipo') === 'cohorte' ? 'cohortes' : 'grupos', 'id')],
            'metodo_pago_id' => [Rule::requiredIf(! app(PasarelaStripe::class)->configurada()), 'nullable', 'integer'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'tipo.required' => 'Elige si te inscribes a un programa o a un módulo suelto.',
            'tipo.in' => 'Elige si te inscribes a un programa o a un módulo suelto.',
            'id.required' => 'Elige el curso en el que te quieres inscribir.',
            'id.integer' => 'El curso elegido no es válido.',
            'id.exists' => 'El curso elegido ya no está disponible.',
            'metodo_pago_id.required' => 'Elige con qué método de pago vas a pagar.',
            'metodo_pago_id.integer' => 'El método de pago elegido no es válido.',
        ];
    }
}
