<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\TipoMetodoPago;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StoreMetodoPagoRequest;
use App\Http\Resources\MetodoPagoResource;
use App\Models\MetodoPago;
use App\Models\User;
use App\Services\PasarelaPagoSimulada;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

/**
 * Metodos de pago del usuario autenticado. Un usuario solo ve y usa los
 * suyos: los de otro responden 404.
 */
class MetodoPagoController extends Controller
{
    /**
     * GET /api/v1/pagos/metodos
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $metodos = MetodoPago::where('user_id', $request->user()->id)
            ->activos()
            ->orderByDesc('predeterminado')
            ->latest('id')
            ->get();

        return MetodoPagoResource::collection($metodos);
    }

    /**
     * POST /api/v1/pagos/metodos
     *
     * De la tarjeta se guarda SOLO marca, ultimos 4 digitos, titular y
     * vencimiento. El numero completo y el CVV se descartan tras validarlos.
     */
    public function store(StoreMetodoPagoRequest $request, PasarelaPagoSimulada $pasarela): JsonResponse
    {
        $usuario = $request->user();
        $tipo = TipoMetodoPago::from($request->validated('tipo'));

        $atributos = [
            'user_id' => $usuario->id,
            'tipo' => $tipo,
            'alias' => $request->validated('alias'),
            'activo' => true,
        ];

        if ($tipo === TipoMetodoPago::Tarjeta) {
            $numero = (string) $request->validated('numero');
            $marca = $pasarela->marcaDeTarjeta($numero);

            $atributos += [
                'marca' => $marca,
                'ultimos_digitos' => substr($numero, -4),
                'titular' => mb_strtoupper(trim((string) $request->validated('titular'))),
                'mes_vencimiento' => (int) $request->validated('mes_vencimiento'),
                'anio_vencimiento' => (int) $request->validated('anio_vencimiento'),
            ];
            $atributos['alias'] ??= ucfirst($marca).' '.substr($numero, -4);
        }

        $metodo = DB::transaction(function () use ($usuario, $atributos, $request) {
            $esPrimero = ! MetodoPago::where('user_id', $usuario->id)->activos()->exists();
            $predeterminado = $esPrimero || $request->boolean('predeterminado');

            if ($predeterminado) {
                MetodoPago::where('user_id', $usuario->id)->update(['predeterminado' => false]);
            }

            return MetodoPago::create($atributos + ['predeterminado' => $predeterminado]);
        });

        return (new MetodoPagoResource($metodo))
            ->additional(['message' => 'Método de pago registrado.'])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * PATCH /api/v1/pagos/metodos/{metodo}/predeterminado
     */
    public function predeterminado(Request $request, int $metodo): MetodoPagoResource
    {
        $usuario = $request->user();
        $metodoPago = self::delUsuario($usuario, $metodo);

        DB::transaction(function () use ($usuario, $metodoPago) {
            MetodoPago::where('user_id', $usuario->id)->update(['predeterminado' => false]);
            $metodoPago->update(['predeterminado' => true]);
        });

        return (new MetodoPagoResource($metodoPago))->additional(['message' => 'Método predeterminado actualizado.']);
    }

    /**
     * DELETE /api/v1/pagos/metodos/{metodo}
     *
     * Si ya tiene transacciones solo se desactiva (el historial lo referencia).
     */
    public function destroy(Request $request, int $metodo): JsonResponse
    {
        $usuario = $request->user();
        $metodoPago = self::delUsuario($usuario, $metodo);

        DB::transaction(function () use ($usuario, $metodoPago) {
            $eraPredeterminado = $metodoPago->predeterminado;

            if ($metodoPago->pagos()->exists()) {
                $metodoPago->update(['activo' => false, 'predeterminado' => false]);
            } else {
                $metodoPago->delete();
            }

            if ($eraPredeterminado) {
                MetodoPago::where('user_id', $usuario->id)->activos()->latest('id')->first()?->update(['predeterminado' => true]);
            }
        });

        return response()->json(['message' => 'Método de pago eliminado.']);
    }

    /** Metodo activo del usuario, o 404 si no existe o es de otro. */
    public static function delUsuario(User $usuario, int $id): MetodoPago
    {
        return MetodoPago::where('user_id', $usuario->id)->activos()->findOrFail($id);
    }
}
