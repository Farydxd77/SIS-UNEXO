<?php

namespace App\Services;

use App\Enums\EstadoCuota;
use App\Enums\EstadoMatricula;
use App\Enums\EstadoPago;
use App\Enums\EstadoPlanPago;
use App\Models\Cuota;
use App\Models\Matricula;
use App\Models\MetodoPago;
use App\Models\Pago;
use App\Models\PlanPago;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Reglas de negocio de pagos: cobra a traves de la pasarela simulada y guarda
 * la transaccion junto con sus efectos (cuota pagada, plan completado,
 * matricula confirmada) en una sola transaccion de base de datos.
 */
class ProcesadorPagos
{
    public function __construct(private PasarelaPagoSimulada $pasarela) {}

    /**
     * Pago unico por un concepto libre.
     */
    public function pagarConcepto(User $usuario, MetodoPago $metodo, string $concepto, float $monto): Pago
    {
        return DB::transaction(fn () => $this->registrarCobro($usuario, $metodo, $concepto, $monto));
    }

    /**
     * Pago al contado de una matricula: el monto es el precio del modulo del grupo.
     * Si se aprueba y la matricula estaba reservada, pasa a activa.
     */
    public function pagarMatricula(User $usuario, MetodoPago $metodo, Matricula $matricula): Pago
    {
        return DB::transaction(function () use ($usuario, $metodo, $matricula) {
            $matricula = Matricula::with('grupo.modulo')->lockForUpdate()->findOrFail($matricula->id);

            if (self::matriculaPagada($matricula)) {
                throw ValidationException::withMessages(['matricula_id' => 'Esta matrícula ya está pagada.']);
            }

            if (! $matricula->esVigente()) {
                throw ValidationException::withMessages(['matricula_id' => 'Solo se pueden pagar matrículas reservadas o activas.']);
            }

            $monto = (float) $matricula->grupo?->modulo?->precio;
            if ($monto <= 0) {
                throw ValidationException::withMessages(['matricula_id' => 'El módulo de esta matrícula no tiene precio definido.']);
            }

            $concepto = 'Matrícula: '.$matricula->grupo->modulo->nombre;
            $pago = $this->registrarCobro($usuario, $metodo, $concepto, $monto, matricula: $matricula);

            if ($pago->estado === EstadoPago::Aprobado && $matricula->estado === EstadoMatricula::Reservada) {
                $matricula->update(['estado' => EstadoMatricula::Activa]);
            }

            return $pago;
        });
    }

    /**
     * Paga una cuota. Las cuotas se pagan en orden; al pagar la ultima el plan
     * queda completado.
     */
    public function pagarCuota(User $usuario, MetodoPago $metodo, Cuota $cuota): Pago
    {
        return DB::transaction(function () use ($usuario, $metodo, $cuota) {
            $cuota = Cuota::lockForUpdate()->findOrFail($cuota->id);
            $plan = PlanPago::lockForUpdate()->findOrFail($cuota->plan_pago_id);

            if (! $plan->estaVigente()) {
                throw ValidationException::withMessages(['cuota' => 'El plan de pagos no está vigente.']);
            }

            if ($cuota->estaPagada()) {
                throw ValidationException::withMessages(['cuota' => 'Esta cuota ya está pagada.']);
            }

            $siguiente = $plan->siguienteCuotaPorPagar();
            if ($siguiente && $siguiente->id !== $cuota->id) {
                throw ValidationException::withMessages(['cuota' => "Primero debes pagar la cuota {$siguiente->numero}."]);
            }

            $concepto = "{$plan->concepto} - Cuota {$cuota->numero} de {$plan->cantidad_cuotas}";
            $pago = $this->registrarCobro($usuario, $metodo, $concepto, (float) $cuota->monto, plan: $plan, cuota: $cuota);

            if ($pago->estado === EstadoPago::Aprobado) {
                $cuota->update(['estado' => EstadoCuota::Pagada, 'pagada_en' => now()]);

                if (! $plan->cuotas()->where('estado', '!=', EstadoCuota::Pagada->value)->exists()) {
                    $plan->update(['estado' => EstadoPlanPago::Completado]);
                }
            }

            return $pago;
        });
    }

    /**
     * Crea un plan con sus cuotas mensuales. Se reparte en centavos para que
     * la suma sea exacta: la ultima cuota absorbe la diferencia del redondeo.
     *
     * @param  array{user_id: int, matricula_id?: int|null, concepto: string, monto_total: float|int|string, cantidad_cuotas: int, fecha_inicio: string}  $datos
     */
    public function crearPlan(array $datos): PlanPago
    {
        return DB::transaction(function () use ($datos) {
            $cantidad = (int) $datos['cantidad_cuotas'];
            $totalCentavos = (int) round(((float) $datos['monto_total']) * 100);
            $cuotaCentavos = intdiv($totalCentavos, $cantidad);
            $inicio = CarbonImmutable::parse($datos['fecha_inicio']);

            $plan = PlanPago::create([
                'user_id' => $datos['user_id'],
                'matricula_id' => $datos['matricula_id'] ?? null,
                'concepto' => $datos['concepto'],
                'monto_total' => $totalCentavos / 100,
                'cantidad_cuotas' => $cantidad,
                'frecuencia' => PlanPago::FRECUENCIA_MENSUAL,
                'fecha_inicio' => $inicio->toDateString(),
                'estado' => EstadoPlanPago::Vigente,
            ]);

            for ($numero = 1; $numero <= $cantidad; $numero++) {
                $centavos = $numero === $cantidad
                    ? $totalCentavos - $cuotaCentavos * ($cantidad - 1)
                    : $cuotaCentavos;

                $plan->cuotas()->create([
                    'numero' => $numero,
                    'monto' => $centavos / 100,
                    'fecha_vencimiento' => $inicio->addMonthsNoOverflow($numero - 1)->toDateString(),
                    'estado' => EstadoCuota::Pendiente,
                ]);
            }

            Cuota::marcarVencidas();

            return $plan->load('cuotas');
        });
    }

    public function cancelarPlan(PlanPago $plan): PlanPago
    {
        if (! $plan->estaVigente()) {
            throw ValidationException::withMessages(['plan' => 'Solo se pueden cancelar planes vigentes.']);
        }

        $plan->update(['estado' => EstadoPlanPago::Cancelado]);

        return $plan;
    }

    public static function matriculaPagada(Matricula $matricula): bool
    {
        return Pago::aprobados()->where('matricula_id', $matricula->id)->exists();
    }

    private function registrarCobro(
        User $usuario,
        MetodoPago $metodo,
        string $concepto,
        float $monto,
        ?PlanPago $plan = null,
        ?Cuota $cuota = null,
        ?Matricula $matricula = null,
    ): Pago {
        $resultado = $this->pasarela->cobrar($metodo, $monto);

        return Pago::create([
            'user_id' => $usuario->id,
            'metodo_pago_id' => $metodo->id,
            'plan_pago_id' => $plan?->id,
            'cuota_id' => $cuota?->id,
            'matricula_id' => $matricula?->id,
            'concepto' => $concepto,
            'monto' => $monto,
            'moneda' => Pago::MONEDA,
            'estado' => $resultado['aprobado'] ? EstadoPago::Aprobado : EstadoPago::Rechazado,
            'codigo_transaccion' => $resultado['codigo_transaccion'],
            'mensaje_pasarela' => $resultado['mensaje'],
        ]);
    }
}
