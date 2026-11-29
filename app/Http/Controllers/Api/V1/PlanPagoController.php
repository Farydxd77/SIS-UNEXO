<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\PlanPagoResource;
use App\Models\Cuota;
use App\Models\PlanPago;
use App\Services\ProcesadorPagos;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Planes de pago del usuario autenticado y pago de sus cuotas.
 */
class PlanPagoController extends Controller
{
    /**
     * GET /api/v1/pagos/mis-planes
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        Cuota::marcarVencidas();

        $planes = PlanPago::where('user_id', $request->user()->id)
            ->with('cuotas')
            ->orderByRaw("case when estado = 'vigente' then 0 else 1 end")
            ->latest('id')
            ->get();

        return PlanPagoResource::collection($planes);
    }

    /**
     * POST /api/v1/pagos/cuotas/{cuota}/pagar  { metodo_pago_id }
     */
    public function pagarCuota(Request $request, int $cuota, ProcesadorPagos $procesador): JsonResponse
    {
        $request->validate(
            ['metodo_pago_id' => ['required', 'integer']],
            ['metodo_pago_id.required' => 'Elige un método de pago.', 'metodo_pago_id.integer' => 'El método de pago no es válido.'],
        );

        $usuario = $request->user();
        $cuotaPropia = Cuota::whereHas('plan', fn (Builder $q) => $q->where('user_id', $usuario->id))->findOrFail($cuota);
        $metodo = MetodoPagoController::delUsuario($usuario, $request->integer('metodo_pago_id'));

        $pago = $procesador->pagarCuota($usuario, $metodo, $cuotaPropia);

        return PagoController::respuestaDeCobro($pago);
    }
}
