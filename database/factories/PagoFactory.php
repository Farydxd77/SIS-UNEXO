<?php

namespace Database\Factories;

use App\Enums\EstadoPago;
use App\Models\MetodoPago;
use App\Models\Pago;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Pago>
 */
class PagoFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'metodo_pago_id' => fn (array $atributos) => MetodoPago::factory()->create(['user_id' => $atributos['user_id']])->id,
            'concepto' => 'Pago de '.fake()->words(2, true),
            'monto' => fake()->randomFloat(2, 50, 1500),
            'moneda' => Pago::MONEDA,
            'estado' => EstadoPago::Aprobado,
            'codigo_transaccion' => 'TX-'.now()->format('Ymd').'-'.Str::upper(Str::random(10)),
            'mensaje_pasarela' => 'Pago aprobado.',
        ];
    }

    public function rechazado(): static
    {
        return $this->state(fn () => ['estado' => EstadoPago::Rechazado, 'mensaje_pasarela' => 'Fondos insuficientes.']);
    }
}
