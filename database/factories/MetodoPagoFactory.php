<?php

namespace Database\Factories;

use App\Enums\TipoMetodoPago;
use App\Models\MetodoPago;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MetodoPago>
 */
class MetodoPagoFactory extends Factory
{
    /**
     * Tarjeta Visa de prueba (4111 1111 1111 1111) vigente.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'tipo' => TipoMetodoPago::Tarjeta,
            'alias' => 'Visa 1111',
            'marca' => 'visa',
            'ultimos_digitos' => '1111',
            'titular' => mb_strtoupper(fake()->name()),
            'mes_vencimiento' => 12,
            'anio_vencimiento' => now()->year + 3,
            'predeterminado' => true,
            'activo' => true,
        ];
    }

    /** Tarjeta de prueba que la pasarela rechaza por fondos insuficientes. */
    public function fondosInsuficientes(): static
    {
        return $this->state(fn () => ['alias' => 'Visa 0002', 'ultimos_digitos' => '0002']);
    }

    public function qr(): static
    {
        return $this->state(fn () => [
            'tipo' => TipoMetodoPago::QrSimple,
            'alias' => 'QR de mi banco',
            'marca' => null,
            'ultimos_digitos' => null,
            'titular' => null,
            'mes_vencimiento' => null,
            'anio_vencimiento' => null,
        ]);
    }
}
