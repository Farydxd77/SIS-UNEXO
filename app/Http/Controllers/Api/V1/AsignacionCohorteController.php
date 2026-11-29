<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Cohortes\AsignarGruposDeCohorte;
use App\Http\Controllers\Controller;
use App\Http\Resources\CohorteResource;
use App\Http\Resources\GrupoPlanificacionResource;
use App\Models\Cohorte;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * "Asignar docentes y Meet": completar todos los grupos de una cohorte en
 * un solo envio, en vez de editarlos uno por uno.
 */
class AsignacionCohorteController extends Controller
{
    /**
     * GET /api/v1/cohortes/{cohorte}/asignacion - Los grupos editables.
     */
    public function show(Cohorte $cohorte, AsignarGruposDeCohorte $asignar): JsonResponse
    {
        $grupos = $asignar->gruposEditables($cohorte)->load(['modulo', 'docente', 'horarios']);

        return response()->json([
            'cohorte' => new CohorteResource($cohorte->load('programa')),
            'grupos' => GrupoPlanificacionResource::collection($grupos),
        ]);
    }

    /**
     * PUT /api/v1/cohortes/{cohorte}/asignacion
     *
     * Cuerpo: { grupos: { [grupo_id]: { docente_id, enlace_meet, horarios: [...] } }, abrir_convocatoria }
     * Si una fila falla responde 422 con errores "grupos.{id}.{campo}" y no guarda nada.
     */
    public function update(Request $request, Cohorte $cohorte, AsignarGruposDeCohorte $asignar): JsonResponse
    {
        $request->validate([
            'grupos' => ['required', 'array'],
            'abrir_convocatoria' => ['boolean'],
        ], [
            'grupos.required' => 'Envía los datos de al menos un grupo.',
            'grupos.array' => 'Los grupos enviados no tienen un formato válido.',
            'abrir_convocatoria.boolean' => 'La opción de abrir convocatoria no es válida.',
        ]);

        try {
            $abiertos = $asignar->ejecutar(
                $cohorte,
                $request->input('grupos'),
                $request->boolean('abrir_convocatoria'),
                $request->user(),
            );
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'No se guardó nada: revisa los grupos marcados en rojo.',
                'errors' => $e->errors(),
            ], 422);
        }

        $mensaje = 'Docentes, Meet y horarios guardados.';
        if ($abiertos > 0) {
            $mensaje .= " {$abiertos} grupo(s) pasaron a convocatoria.";
        }

        return response()->json([
            'mensaje' => $mensaje,
            'abiertos' => $abiertos,
            'cohorte' => new CohorteResource($cohorte->refresh()->load('programa')),
        ]);
    }
}
