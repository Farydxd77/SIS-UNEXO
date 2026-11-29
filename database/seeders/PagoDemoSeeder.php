<?php

namespace Database\Seeders;

use App\Enums\EstadoCuota;
use App\Enums\TipoMetodoPago;
use App\Models\MetodoPago;
use App\Models\User;
use App\Services\ProcesadorPagos;
use Illuminate\Database\Seeder;

/**
 * Datos de demostracion del modulo de pagos para los estudiantes existentes:
 * metodos de pago, un plan de cuotas con cuotas pagadas y pagos unicos
 * (aprobados y uno rechazado). Uso:  php artisan db:seed --class=PagoDemoSeeder
 * Es idempotente: omite a los estudiantes que ya tienen metodos de pago.
 */
class PagoDemoSeeder extends Seeder
{
    public function run(ProcesadorPagos $procesador): void
    {
        $estudiantes = User::conRol(User::ROL_ESTUDIANTE)->activos()
            ->whereDoesntHave('roles', fn ($q) => $q->where('nombre', User::ROL_ADMINISTRADOR))
            ->orderBy('id')
            ->limit(15)
            ->get()
            ->reject(fn (User $usuario) => MetodoPago::where('user_id', $usuario->id)->exists());

        if ($estudiantes->isEmpty()) {
            $this->command?->warn('No hay estudiantes sin datos de pago: no se creó nada.');

            return;
        }

        foreach ($estudiantes->values() as $indice => $estudiante) {
            $tarjeta = MetodoPago::create([
                'user_id' => $estudiante->id,
                'tipo' => TipoMetodoPago::Tarjeta,
                'alias' => 'Visa 1111',
                'marca' => 'visa',
                'ultimos_digitos' => '1111',
                'titular' => mb_strtoupper($estudiante->nombre_completo),
                'mes_vencimiento' => 12,
                'anio_vencimiento' => now()->year + 3,
                'predeterminado' => true,
                'activo' => true,
            ]);

            $sinFondos = MetodoPago::create([
                'user_id' => $estudiante->id,
                'tipo' => TipoMetodoPago::Tarjeta,
                'alias' => 'Visa sin fondos',
                'marca' => 'visa',
                'ultimos_digitos' => '0002',
                'titular' => mb_strtoupper($estudiante->nombre_completo),
                'mes_vencimiento' => 6,
                'anio_vencimiento' => now()->year + 2,
                'predeterminado' => false,
                'activo' => true,
            ]);

            $qr = MetodoPago::create([
                'user_id' => $estudiante->id,
                'tipo' => TipoMetodoPago::QrSimple,
                'alias' => 'QR de mi banco',
                'predeterminado' => false,
                'activo' => true,
            ]);

            $procesador->pagarConcepto($estudiante, $tarjeta, 'Derecho de inscripción', 150);
            $procesador->pagarConcepto($estudiante, $qr, 'Certificado digital', 80);
            $procesador->pagarConcepto($estudiante, $sinFondos, 'Material del curso', 220);

            $plan = $procesador->crearPlan([
                'user_id' => $estudiante->id,
                'concepto' => 'Plan de pagos del programa',
                'monto_total' => 3600,
                'cantidad_cuotas' => 6,
                'fecha_inicio' => now()->subMonths(2 + $indice % 3)->toDateString(),
            ]);

            // Paga las cuotas ya vencidas menos una, para dejar una vencida a la vista.
            $vencidas = $plan->cuotas()->where('estado', EstadoCuota::Vencida->value)->get();
            foreach ($vencidas->slice(0, max(0, $vencidas->count() - 1)) as $cuota) {
                $procesador->pagarCuota($estudiante, $tarjeta, $cuota);
            }
        }

        $this->command?->info("Datos de pago creados para {$estudiantes->count()} estudiante(s).");
    }
}
