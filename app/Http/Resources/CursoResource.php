<?php

namespace App\Http\Resources;

use App\Enums\EstadoMatricula;
use App\Models\Grupo;
use App\Models\Horario;
use App\Models\Matricula;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Un curso de "Mis cursos": el grupo, la matricula del alumno (si lo
 * cursa), la categoria (programa o modulo suelto), el momento y el avance.
 *
 * El recurso recibe el arreglo armado por Api\V1\MisCursosController.
 */
class CursoResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var Grupo $grupo */
        $grupo = $this->resource['grupo'];
        /** @var Matricula|null $matricula */
        $matricula = $this->resource['matricula'];

        return [
            'grupo' => [
                'id' => $grupo->id,
                'modulo_id' => $grupo->modulo_id,
                'nombre' => $grupo->nombre_completo,
                'modulo' => $grupo->modulo->nombre,
                'modulo_codigo' => $grupo->modulo->codigo,
                'estado' => $grupo->estado->value,
                'estado_etiqueta' => $grupo->estado->etiqueta(),
                'fecha_inicio' => $grupo->fecha_inicio?->toDateString(),
                'fecha_fin' => $grupo->fecha_fin?->toDateString(),
                'docente' => $grupo->docente?->nombre_completo,
                'horarios' => $grupo->horarios->map(fn (Horario $horario) => $horario->resumenCorto())->values(),
                // RN 3.9: el docente siempre; el alumno solo con matricula activa.
                'enlace_meet' => $matricula === null || $matricula->estado === EstadoMatricula::Activa ? $grupo->enlace_meet : null,
            ],
            'matricula' => $matricula ? [
                'id' => $matricula->id,
                'estado' => $matricula->estado->value,
                'estado_etiqueta' => $matricula->estado->etiqueta(),
                'vigente' => $matricula->esVigente(),
                'nota_final' => $matricula->nota_final !== null ? (float) $matricula->nota_final : null,
                'resultado' => $matricula->resultado?->value,
                'resultado_etiqueta' => $matricula->resultado?->etiqueta(),
                'resultado_color' => $matricula->resultado?->color(),
            ] : null,
            'categoria' => $this->resource['categoria'],
            'momento' => $this->resource['momento'],
            'progreso' => $this->resource['progreso'],
        ];
    }
}
