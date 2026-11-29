<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\EstadoCuota;
use App\Enums\EstadoPago;
use App\Enums\EstadoPlanPago;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StorePagoRequest;
use App\Http\Resources\PagoResource;
use App\Models\Cuota;
use App\Models\Matricula;
use App\Models\Pago;
use App\Services\ProcesadorPagos;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Pagos del usuario autenticado: historial, pago unico y resumen.
 */
class PagoController extends Controller
{
    /**
     * GET /api/v1/pagos/mis-pagos?estado=
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filtros = $request->validate([
            'estado' => ['nullable', 'in:'.implode(',', array_column(EstadoPago::cases(), 'value'))],
        ], [
            'estado.in' => 'El estado no es válido.',
        ]);

        $pagos = Pago::where('user_id', $request->user()->id)
            ->with('metodoPago')
            ->when($filtros['estado'] ?? null, fn (Builder $q, string $estado) => $q->where('estado', $estado))
            ->latest('id')
            ->paginate(15);

        return PagoResource::collection($pagos);
    }

    /**
     * POST /api/v1/pagos - Pago unico (concepto + monto, o una matricula propia).
     */
    public function store(StorePagoRequest $request, ProcesadorPagos $procesador): JsonResponse
    {
        $usuario = $request->user();
        $metodo = MetodoPagoController::delUsuario($usuario, $request->integer('metodo_pago_id'));

        if ($request->filled('matricula_id')) {
            $matricula = Matricula::delEstudiante($usuario->id)->findOrFail($request->integer('matricula_id'));
            $pago = $procesador->pagarMatricula($usuario, $metodo, $matricula);
        } else {
            $pago = $procesador->pagarConcepto(
                $usuario,
                $metodo,
                trim((string) $request->validated('concepto')),
                (float) $request->validated('monto'),
            );
        }

        return self::respuestaDeCobro($pago);
    }

    /**
     * GET /api/v1/pagos/resumen - Total pagado, pendiente y proxima cuota.
     */
    public function resumen(Request $request): JsonResponse
    {
        $usuarioId = $request->user()->id;
        Cuota::marcarVencidas();

        $cuotasPendientes = Cuota::query()
            ->with('plan:id,concepto,cantidad_cuotas')
            ->whereHas('plan', fn (Builder $q) => $q->where('user_id', $usuarioId)->where('estado', EstadoPlanPago::Vigente->value))
            ->where('estado', '!=', EstadoCuota::Pagada->value)
            ->orderBy('fecha_vencimiento')
            ->orderBy('numero')
            ->get();

        $proxima = $cuotasPendientes->first();

        return response()->json([
            'moneda' => Pago::MONEDA,
            'total_pagado' => (float) Pago::where('user_id', $usuarioId)->aprobados()->sum('monto'),
            'cantidad_pagos' => Pago::where('user_id', $usuarioId)->aprobados()->count(),
            'total_pendiente' => (float) $cuotasPendientes->sum('monto'),
            'cuotas_vencidas' => $cuotasPendientes->where('estado', EstadoCuota::Vencida)->count(),
            'planes_vigentes' => $cuotasPendientes->pluck('plan_pago_id')->unique()->count(),
            'proxima_cuota' => $proxima ? [
                'id' => $proxima->id,
                'plan_pago_id' => $proxima->plan_pago_id,
                'concepto' => $proxima->plan->concepto,
                'numero' => $proxima->numero,
                'cantidad_cuotas' => $proxima->plan->cantidad_cuotas,
                'monto' => (float) $proxima->monto,
                'fecha_vencimiento' => $proxima->fecha_vencimiento->toDateString(),
                'estado' => $proxima->estado->value,
            ] : null,
        ]);
    }

    /**
     * GET /api/v1/pagos/matriculas-por-pagar - Matriculas vigentes propias sin pago aprobado.
     */
    public function matriculasPorPagar(Request $request): JsonResponse
    {
        $matriculas = Matricula::delEstudiante($request->user()->id)
            ->vigentes()
            ->with('grupo.modulo')
            ->whereHas('grupo.modulo')
            ->whereNotIn('id', Pago::aprobados()->whereNotNull('matricula_id')->select('matricula_id'))
            ->latest('id')
            ->get();

        return response()->json([
            'data' => $matriculas->map(fn (Matricula $matricula) => [
                'id' => $matricula->id,
                'modulo' => $matricula->grupo->modulo->nombre,
                'grupo' => $matricula->grupo->nombre_completo,
                'estado' => $matricula->estado->value,
                'precio' => (float) $matricula->grupo->modulo->precio,
            ])->values(),
        ]);
    }

    /** 201 con la transaccion; el estado dice si la pasarela aprobo o rechazo. */
    public static function respuestaDeCobro(Pago $pago): JsonResponse
    {
        $aprobado = $pago->estado === EstadoPago::Aprobado;

        return (new PagoResource($pago->load('metodoPago')))
            ->additional(['message' => $aprobado ? 'Pago aprobado.' : 'Pago rechazado: '.$pago->mensaje_pasarela])
            ->response()
            ->setStatusCode(201);
    }
}
