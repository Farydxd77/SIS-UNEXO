<?php

namespace App\Http\Resources;

use App\Models\Pago;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Pago
 */
class PagoResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'codigo_transaccion' => $this->codigo_transaccion,
            'concepto' => $this->concepto,
            'monto' => (float) $this->monto,
            'moneda' => $this->moneda,
            'estado' => $this->estado->value,
            'mensaje' => $this->mensaje_pasarela,
            // Los pagos por Stripe no usan un metodo guardado: la tarjeta la maneja Stripe.
            'metodo' => $this->whenLoaded('metodoPago', fn () => $this->metodoPago ? [
                'id' => $this->metodoPago->id,
                'tipo' => $this->metodoPago->tipo->value,
                'descripcion' => $this->metodoPago->descripcion(),
            ] : [
                'id' => null,
                'tipo' => 'tarjeta',
                'descripcion' => $this->pasarela === 'stripe' ? 'Stripe (tarjeta)' : 'Sin método',
            ]),
            'pasarela' => $this->pasarela,
            'usuario' => $this->whenLoaded('usuario', fn () => [
                'id' => $this->usuario->id,
                'nombre_completo' => $this->usuario->nombre_completo,
                'email' => $this->usuario->email,
            ]),
            'plan_pago_id' => $this->plan_pago_id,
            'cuota_id' => $this->cuota_id,
            'matricula_id' => $this->matricula_id,
            'fecha' => $this->created_at?->toIso8601String(),
        ];
    }
}
