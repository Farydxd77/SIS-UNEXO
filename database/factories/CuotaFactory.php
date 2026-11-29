<?php

namespace Database\Factories;

use App\Enums\EstadoCuota;
use App\Models\Cuota;
use App\Models\PlanPago;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Cuota>
 */
class CuotaFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'plan_pago_id' => PlanPago::factory(),
            'numero' => 1,
            'monto' => 500,
            'fecha_vencimiento' => today()->addMonth()->toDateString(),
            'estado' => EstadoCuota::Pendiente,
            'pagada_en' => null,
        ];
    }
}
