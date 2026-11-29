<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Matriculas\RegistrarNotas;
use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Enums\ResultadoMatricula;
use App\Http\Controllers\Controller;
use App\Http\Requests\RegistrarNotasRequest;
use App\Models\Grupo;
use App\Models\Matricula;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * MODULO 4 - Registro de notas (API).
 * RN 4.10: solo el docente del grupo carga sus notas; el admin corrige.
 */
class NotaController extends Controller
{
    /**
     * GET /api/v1/cursos/{grupo}/notas - Planilla de notas del grupo.
     */
    public function index(Request $request, Grupo $grupo): JsonResponse
    {
        Gate::authorize('registrarNotas', $grupo);

        if ($respuesta = $this->rechazarSiNoAdmiteNotas($grupo)) {
            return $respuesta;
        }

        $grupo->load(['modulo', 'docente']);
        $esAdmin = $request->user()->esAdministrador();

        $matriculas = $grupo->matriculas()
            ->with('estudiante')
            ->whereIn('estado', [EstadoMatricula::Activa->value, EstadoMatricula::Finalizada->value])
            ->get()
            ->sortBy(fn (Matricula $m) => $m->estudiante->apellidos)
            ->values();

        return response()->json([
            'data' => [
                'grupo' => [
                    'id' => $grupo->id,
                    'nombre' => $grupo->nombre_completo,
                    'estado_etiqueta' => $grupo->estado->etiqueta(),
                    'docente' => $grupo->docente?->nombre_completo,
                ],
                'es_admin' => $esAdmin,
                'nota_minima' => ResultadoMatricula::NOTA_MINIMA_APROBACION,
                'matriculas' => $matriculas->map(fn (Matricula $m) => [
                    'id' => $m->id,
                    'nombre_completo' => $m->estudiante->nombre_completo,
                    'documento' => $m->estudiante->documento,
                    'estado' => $m->estado->value,
                    'estado_etiqueta' => $m->estado->etiqueta(),
                    'estado_color' => $m->estado->color(),
                    'nota_final' => $m->nota_final !== null ? (float) $m->nota_final : null,
                    'resultado_etiqueta' => $m->resultado?->etiqueta(),
                    'resultado_color' => $m->resultado?->color(),
                    // El docente solo edita activas; el admin tambien corrige finalizadas.
                    'editable' => $m->estado === EstadoMatricula::Activa || $esAdmin,
                ]),
            ],
        ]);
    }

    /**
     * PUT /api/v1/cursos/{grupo}/notas - body: { notas: { matricula_id: nota|null } }
     */
    public function update(RegistrarNotasRequest $request, Grupo $grupo, RegistrarNotas $registrar): JsonResponse
    {
        if ($respuesta = $this->rechazarSiNoAdmiteNotas($grupo)) {
            return $respuesta;
        }

        $resultado = $registrar->ejecutar($grupo, $request->validated('notas'), $request->user());

        $mensaje = "{$resultado['guardadas']} nota(s) guardada(s).";
        if ($resultado['finalizadas'] > 0) {
            $mensaje .= " Todas las notas están cargadas: {$resultado['finalizadas']} matrícula(s) pasaron a finalizada.";
        }

        return response()->json([
            'message' => $mensaje,
            'guardadas' => $resultado['guardadas'],
            'finalizadas' => $resultado['finalizadas'],
        ]);
    }

    /** Las notas se cargan cuando el grupo se esta dictando o ya termino. */
    public static function admiteNotas(Grupo $grupo): bool
    {
        return in_array($grupo->estado, [EstadoGrupo::EnCurso, EstadoGrupo::Finalizado], true);
    }

    private function rechazarSiNoAdmiteNotas(Grupo $grupo): ?JsonResponse
    {
        if (self::admiteNotas($grupo)) {
            return null;
        }

        return response()->json([
            'message' => "Las notas se cargan cuando el grupo está en curso o finalizado (ahora: {$grupo->estado->etiqueta()}).",
        ], 422);
    }
}
