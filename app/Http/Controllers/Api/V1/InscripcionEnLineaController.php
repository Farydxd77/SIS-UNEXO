<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Matriculas\InscribirEstudiante;
use App\Enums\EstadoGrupo;
use App\Enums\EstadoPago;
use App\Enums\OrigenMatricula;
use App\Exceptions\ReglaDeNegocioException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\InscripcionEnLineaRequest;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\Pago;
use App\Models\User;
use App\Services\PasarelaPagoSimulada;
use App\Services\PasarelaStripe;
use App\Services\ProcesadorPagos;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

/**
 * Inscripcion en linea: el estudiante elige un programa (cohorte) o un
 * modulo suelto (grupo) en la oferta, paga al contado y queda matriculado.
 *
 * - Con Stripe configurado (modo de prueba): iniciar() crea una sesion de
 *   Stripe Checkout y devuelve su URL; al volver, confirmar() verifica con
 *   Stripe que el cobro se hizo y recien ahi matricula.
 * - Sin Stripe: se cobra con la pasarela simulada y un metodo de pago guardado.
 */
class InscripcionEnLineaController extends Controller
{
    public function __construct(
        private PasarelaStripe $stripe,
        private InscribirEstudiante $inscribir,
    ) {}

    /**
     * GET /api/v1/inscripcion-en-linea/configuracion
     */
    public function configuracion(): JsonResponse
    {
        return response()->json(['pasarela' => $this->stripe->configurada() ? 'stripe' : 'simulada']);
    }

    /**
     * POST /api/v1/inscripcion-en-linea
     */
    public function iniciar(InscripcionEnLineaRequest $request, ProcesadorPagos $procesador, PasarelaPagoSimulada $simulada): JsonResponse
    {
        $usuario = $request->user();

        try {
            [$grupos, $concepto, $monto] = $this->detalle($request->validated('tipo'), (int) $request->validated('id'));
        } catch (ReglaDeNegocioException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        if ($motivo = $this->inscribir->verificar($usuario, $grupos)) {
            return response()->json(['message' => $motivo], 422);
        }

        $inscripcion = ['tipo' => $request->validated('tipo'), 'id' => (int) $request->validated('id')];

        if ($this->stripe->configurada()) {
            $pago = Pago::create([
                'user_id' => $usuario->id,
                'pasarela' => 'stripe',
                'concepto' => $concepto,
                'monto' => $monto,
                'moneda' => Pago::MONEDA,
                'estado' => EstadoPago::Pendiente,
                'codigo_transaccion' => $simulada->generarCodigoTransaccion(),
                'mensaje_pasarela' => 'Esperando el pago en Stripe.',
                'inscripcion' => $inscripcion,
            ]);

            try {
                $sesion = $this->stripe->crearCheckout(
                    $concepto,
                    $monto,
                    $usuario->email,
                    url('/inscripcion/resultado').'?session_id={CHECKOUT_SESSION_ID}',
                    url('/oferta').'?pago=cancelado',
                    ['pago_id' => $pago->id, 'user_id' => $usuario->id],
                );
            } catch (ReglaDeNegocioException $e) {
                $pago->update(['estado' => EstadoPago::Rechazado, 'mensaje_pasarela' => $e->getMessage()]);

                return response()->json(['message' => $e->getMessage()], 422);
            }

            $pago->update(['referencia_externa' => $sesion['id']]);

            return response()->json(['pasarela' => 'stripe', 'url' => $sesion['url']], 201);
        }

        // Sin Stripe: cobro inmediato con la pasarela simulada.
        $metodo = MetodoPagoController::delUsuario($usuario, $request->integer('metodo_pago_id'));
        $pago = $procesador->pagarConcepto($usuario, $metodo, $concepto, $monto);
        $pago->update(['inscripcion' => $inscripcion]);

        if ($pago->estado !== EstadoPago::Aprobado) {
            return response()->json(['message' => 'El pago fue rechazado: '.$pago->mensaje_pasarela], 422);
        }

        return $this->matricular($pago, $usuario, $grupos);
    }

    /**
     * POST /api/v1/inscripcion-en-linea/confirmar - Al volver de Stripe.
     */
    public function confirmar(Request $request): JsonResponse
    {
        $datos = $request->validate(
            ['session_id' => ['required', 'string', 'max:255']],
            ['session_id.required' => 'Falta el identificador del pago de Stripe.'],
        );

        $usuario = $request->user();
        $pago = Pago::where('referencia_externa', $datos['session_id'])->where('user_id', $usuario->id)->first();

        if (! $pago) {
            return response()->json(['message' => 'No encontramos ese pago.'], 404);
        }

        // Volver a abrir la pagina de resultado no matricula dos veces.
        if ($pago->estado === EstadoPago::Aprobado && $pago->matricula_id) {
            return response()->json(['message' => 'Tu inscripción ya estaba confirmada.', 'pago' => $pago->codigo_transaccion]);
        }

        $sesion = $this->stripe->obtenerSesion($datos['session_id']);

        if (($sesion['payment_status'] ?? null) !== 'paid') {
            return response()->json(['message' => 'Stripe todavía no confirmó el pago. Si cancelaste, puedes volver a intentarlo desde la oferta.'], 422);
        }

        $pago->update(['estado' => EstadoPago::Aprobado, 'mensaje_pasarela' => 'Pago confirmado por Stripe.']);
        [$grupos] = $this->detalle($pago->inscripcion['tipo'], (int) $pago->inscripcion['id']);

        return $this->matricular($pago, $usuario, $grupos);
    }

    /**
     * Inscribe tras un pago aprobado y vincula la matricula al pago.
     *
     * @param  Collection<int, Grupo>  $grupos
     */
    private function matricular(Pago $pago, User $usuario, Collection $grupos): JsonResponse
    {
        try {
            $resultado = $this->inscribir->ejecutar(['documento' => $usuario->documento], $grupos, OrigenMatricula::Web);
        } catch (ReglaDeNegocioException $e) {
            $pago->update(['mensaje_pasarela' => 'Pago recibido, pero no se pudo inscribir (requiere devolución): '.$e->getMessage()]);

            return response()->json(['message' => 'Recibimos tu pago, pero no se pudo completar la inscripción: '.$e->getMessage().' Comunícate con UNEXO para la devolución.'], 422);
        }

        $pago->update(['matricula_id' => $resultado['matriculas']->first()->id]);

        return response()->json([
            'message' => '¡Listo! Pagaste '.number_format((float) $pago->monto, 2, ',', '.').' Bs y quedaste inscrito en '.$pago->concepto.'.',
            'pago' => $pago->codigo_transaccion,
            'matriculas' => $resultado['matriculas']->map(fn ($matricula) => ['id' => $matricula->id, 'grupo_id' => $matricula->grupo_id])->values(),
        ], 201);
    }

    /**
     * Grupos que se inscriben, concepto del pago y monto al contado.
     *
     * @return array{0: Collection<int, Grupo>, 1: string, 2: float}
     */
    private function detalle(string $tipo, int $id): array
    {
        if ($tipo === 'cohorte') {
            $cohorte = Cohorte::with('programa')->findOrFail($id);
            $grupos = $cohorte->grupos()->whereNotIn('estado', EstadoGrupo::cerrados())->orderBy('fecha_inicio')->get();

            return [$grupos, "Programa {$cohorte->programa->nombre} ({$cohorte->nombre})", (float) $cohorte->programa->precio_contado];
        }

        $grupo = Grupo::with('modulo')->findOrFail($id);

        if (! $grupo->modulo->se_oferta_por_separado) {
            throw new ReglaDeNegocioException("El módulo {$grupo->modulo->nombre} solo se ofrece dentro de su programa.");
        }

        return [collect([$grupo]), "Módulo {$grupo->modulo->nombre} ({$grupo->nombre_completo})", (float) $grupo->modulo->precio];
    }
}
