<?php

namespace Database\Factories;

use App\Enums\EstadoPlanPago;
use App\Models\PlanPago;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Plan SIN cuotas: para un plan completo usa ProcesadorPagos::crearPlan().
 *
 * @extends Factory<PlanPago>
 */
class PlanPagoFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'matricula_id' => null,
            'concepto' => 'Plan de pagos '.fake()->words(2, true),
            'monto_total' => 1500,
            'cantidad_cuotas' => 3,
            'frecuencia' => PlanPago::FRECUENCIA_MENSUAL,
            'fecha_inicio' => today()->toDateString(),
            'estado' => EstadoPlanPago::Vigente,
        ];
    }
}
