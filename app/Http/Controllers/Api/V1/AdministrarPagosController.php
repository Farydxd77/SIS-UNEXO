<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\EstadoCuota;
use App\Enums\EstadoPago;
use App\Enums\EstadoPlanPago;
use App\Enums\TipoMetodoPago;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StorePlanPagoRequest;
use App\Http\Resources\PagoResource;
use App\Http\Resources\PlanPagoResource;
use App\Models\Cuota;
use App\Models\Matricula;
use App\Models\Pago;
use App\Models\PlanPago;
use App\Models\User;
use App\Services\ProcesadorPagos;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

/**
 * Administracion de pagos: todas las transacciones, planes de pago de los
 * estudiantes y estadisticas para el modulo de analitica.
 */
class AdministrarPagosController extends Controller
{
    /**
     * GET /api/v1/pagos/transacciones?estado=&tipo=&buscar=&user_id=&desde=&hasta=&page=
     */
    public function transacciones(Request $request): AnonymousResourceCollection
    {
        $filtros = $request->validate([
            'estado' => ['nullable', 'in:'.implode(',', array_column(EstadoPago::cases(), 'value'))],
            'tipo' => ['nullable', 'in:'.implode(',', array_column(TipoMetodoPago::cases(), 'value'))],
            'buscar' => ['nullable', 'string', 'max:100'],
            'user_id' => ['nullable', 'integer'],
            'desde' => ['nullable', 'date'],
            'hasta' => ['nullable', 'date', 'after_or_equal:desde'],
        ], [
            'estado.in' => 'El estado no es válido.',
            'tipo.in' => 'El tipo de método no es válido.',
            'buscar.max' => 'La búsqueda no puede superar los 100 caracteres.',
            'desde.date' => 'La fecha "desde" no es válida.',
            'hasta.date' => 'La fecha "hasta" no es válida.',
            'hasta.after_or_equal' => 'La fecha "hasta" debe ser igual o posterior a "desde".',
        ]);

        $pagos = Pago::query()
            ->with(['metodoPago', 'usuario:id,name,apellidos,email'])
            ->when($filtros['estado'] ?? null, fn (Builder $q, string $estado) => $q->where('estado', $estado))
            ->when($filtros['tipo'] ?? null, fn (Builder $q, string $tipo) => $q->whereHas('metodoPago', fn (Builder $m) => $m->where('tipo', $tipo)))
            ->when($filtros['user_id'] ?? null, fn (Builder $q, int|string $id) => $q->where('user_id', $id))
            ->when($filtros['buscar'] ?? null, function (Builder $q, string $texto) {
                $q->where(fn (Builder $w) => $w->where('codigo_transaccion', 'ilike', "%{$texto}%")
                    ->orWhere('concepto', 'ilike', "%{$texto}%")
                    ->orWhereHas('usuario', fn (Builder $u) => $u->where('name', 'ilike', "%{$texto}%")
                        ->orWhere('apellidos', 'ilike', "%{$texto}%")
                        ->orWhere('email', 'ilike', "%{$texto}%")));
            })
            ->when($filtros['desde'] ?? null, fn (Builder $q, string $desde) => $q->whereDate('created_at', '>=', $desde))
            ->when($filtros['hasta'] ?? null, fn (Builder $q, string $hasta) => $q->whereDate('created_at', '<=', $hasta))
            ->latest('id')
            ->paginate(20);

        return PagoResource::collection($pagos);
    }

    /**
     * GET /api/v1/pagos/estadisticas?meses=12
     *
     * Consumido por el modulo de analitica. Los montos son de pagos APROBADOS.
     */
    public function estadisticas(Request $request): JsonResponse
    {
        $validados = $request->validate(
            ['meses' => ['nullable', 'integer', 'between:1,36']],
            ['meses.integer' => 'Los meses deben ser un número entero.', 'meses.between' => 'Los meses deben estar entre 1 y 36.'],
        );
        $meses = (int) ($validados['meses'] ?? 12);

        $desde = now()->startOfMonth()->subMonths($meses - 1);
        Cuota::marcarVencidas();

        $porMes = Pago::aprobados()
            ->where('created_at', '>=', $desde)
            ->select(DB::raw("to_char(created_at, 'YYYY-MM') as mes"), DB::raw('sum(monto) as total'), DB::raw('count(*) as cantidad'))
            ->groupBy('mes')
            ->get()
            ->keyBy('mes');

        $ingresosPorMes = collect(range(0, $meses - 1))->map(function (int $i) use ($desde, $porMes) {
            $mes = $desde->copy()->addMonths($i)->format('Y-m');

            return [
                'mes' => $mes,
                'total' => round((float) ($porMes[$mes]->total ?? 0), 2),
                'cantidad' => (int) ($porMes[$mes]->cantidad ?? 0),
            ];
        })->values();

        $porEstado = Pago::query()
            ->select('estado', DB::raw('count(*) as cantidad'), DB::raw('sum(monto) as total'))
            ->groupBy('estado')
            ->get()
            ->keyBy(fn (Pago $fila) => $fila->estado->value);

        $porMetodo = Pago::aprobados()
            // Los pagos por Stripe no tienen metodo guardado: son con tarjeta.
            ->leftJoin('metodos_pago', 'metodos_pago.id', '=', 'pagos.metodo_pago_id')
            ->select(DB::raw("coalesce(metodos_pago.tipo, 'tarjeta') as tipo"), DB::raw('count(*) as cantidad'), DB::raw('sum(pagos.monto) as total'))
            ->groupBy(DB::raw("coalesce(metodos_pago.tipo, 'tarjeta')"))
            ->get()
            ->keyBy('tipo');

        $aprobados = (int) ($porEstado[EstadoPago::Aprobado->value]->cantidad ?? 0);
        $rechazados = (int) ($porEstado[EstadoPago::Rechazado->value]->cantidad ?? 0);
        $planes = PlanPago::select('estado', DB::raw('count(*) as cantidad'))->groupBy('estado')->get()
            ->mapWithKeys(fn (PlanPago $fila) => [$fila->estado->value => (int) $fila->cantidad]);

        $cuotasAbiertas = Cuota::whereHas('plan', fn (Builder $q) => $q->where('estado', EstadoPlanPago::Vigente->value))
            ->where('estado', '!=', EstadoCuota::Pagada->value);

        return response()->json([
            'moneda' => Pago::MONEDA,
            'meses' => $meses,
            'total_recaudado' => round((float) ($porEstado[EstadoPago::Aprobado->value]->total ?? 0), 2),
            'aprobados' => $aprobados,
            'rechazados' => $rechazados,
            'tasa_aprobacion' => $aprobados + $rechazados > 0 ? round($aprobados * 100 / ($aprobados + $rechazados), 1) : 0,
            'ingresos_por_mes' => $ingresosPorMes,
            'por_metodo' => collect(TipoMetodoPago::cases())->map(fn (TipoMetodoPago $tipo) => [
                'tipo' => $tipo->value,
                'etiqueta' => $tipo->etiqueta(),
                'cantidad' => (int) ($porMetodo[$tipo->value]->cantidad ?? 0),
                'total' => round((float) ($porMetodo[$tipo->value]->total ?? 0), 2),
            ])->values(),
            'planes' => [
                'vigentes' => $planes[EstadoPlanPago::Vigente->value] ?? 0,
                'completados' => $planes[EstadoPlanPago::Completado->value] ?? 0,
                'cancelados' => $planes[EstadoPlanPago::Cancelado->value] ?? 0,
            ],
            'monto_pendiente_cuotas' => round((float) (clone $cuotasAbiertas)->sum('monto'), 2),
            'cuotas_vencidas' => (clone $cuotasAbiertas)->where('estado', EstadoCuota::Vencida->value)->count(),
        ]);
    }

    /**
     * GET /api/v1/pagos/planes?user_id=&estado=&page=
     */
    public function planes(Request $request): AnonymousResourceCollection
    {
        $filtros = $request->validate([
            'user_id' => ['nullable', 'integer'],
            'estado' => ['nullable', 'in:'.implode(',', array_column(EstadoPlanPago::cases(), 'value'))],
        ], [
            'estado.in' => 'El estado no es válido.',
        ]);

        Cuota::marcarVencidas();

        $planes = PlanPago::query()
            ->with(['cuotas', 'usuario:id,name,apellidos,email'])
            ->when($filtros['user_id'] ?? null, fn (Builder $q, int|string $id) => $q->where('user_id', $id))
            ->when($filtros['estado'] ?? null, fn (Builder $q, string $estado) => $q->where('estado', $estado))
            ->latest('id')
            ->paginate(15);

        return PlanPagoResource::collection($planes);
    }

    /**
     * POST /api/v1/pagos/planes - Crea el plan y genera sus cuotas mensuales.
     */
    public function crearPlan(StorePlanPagoRequest $request, ProcesadorPagos $procesador): JsonResponse
    {
        $plan = $procesador->crearPlan($request->validated());

        return (new PlanPagoResource($plan->load('usuario:id,name,apellidos,email')))
            ->additional(['message' => 'Plan de pagos creado.'])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * PATCH /api/v1/pagos/planes/{plan}/cancelar
     */
    public function cancelarPlan(PlanPago $plan, ProcesadorPagos $procesador): PlanPagoResource
    {
        $procesador->cancelarPlan($plan);

        return (new PlanPagoResource($plan->load(['cuotas', 'usuario:id,name,apellidos,email'])))
            ->additional(['message' => 'Plan de pagos cancelado.']);
    }

    /**
     * GET /api/v1/pagos/estudiantes?buscar= - Para elegir a quien crear un plan.
     */
    public function estudiantes(Request $request): JsonResponse
    {
        $buscar = $request->validate(
            ['buscar' => ['nullable', 'string', 'max:100']],
            ['buscar.max' => 'La búsqueda no puede superar los 100 caracteres.'],
        )['buscar'] ?? null;

        $estudiantes = User::query()
            ->activos()
            ->conRol(User::ROL_ESTUDIANTE)
            ->with(['matriculas' => fn ($q) => $q->vigentes()->with('grupo.modulo')])
            ->when($buscar, fn (Builder $q, string $texto) => $q->where(fn (Builder $w) => $w->where('name', 'ilike', "%{$texto}%")
                ->orWhere('apellidos', 'ilike', "%{$texto}%")
                ->orWhere('email', 'ilike', "%{$texto}%")
                ->orWhere('documento', 'ilike', "%{$texto}%")))
            ->orderBy('name')
            ->limit(10)
            ->get();

        return response()->json([
            'data' => $estudiantes->map(fn (User $usuario) => [
                'id' => $usuario->id,
                'nombre_completo' => $usuario->nombre_completo,
                'email' => $usuario->email,
                'documento' => $usuario->documento,
                'matriculas' => $usuario->matriculas->map(fn (Matricula $matricula) => [
                    'id' => $matricula->id,
                    'modulo' => $matricula->grupo?->modulo?->nombre,
                    'grupo' => $matricula->grupo?->nombre_completo,
                    'precio' => (float) $matricula->grupo?->modulo?->precio,
                ])->values(),
            ])->values(),
        ]);
    }
}
