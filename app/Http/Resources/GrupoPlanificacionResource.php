<?php

namespace App\Http\Resources;

use App\Enums\EstadoGrupo;
use App\Models\Grupo;
use App\Models\Horario;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Grupo visto por quien planifica (administrador): incluye docente,
 * enlace de Meet, horarios, cupo y a que estados puede pasar.
 *
 * @mixin Grupo
 */
class GrupoPlanificacionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->nombre_completo,
            'version' => $this->version,
            'modulo' => $this->whenLoaded('modulo', fn () => [
                'id' => $this->modulo->id,
                'codigo' => $this->modulo->codigo,
                'nombre' => $this->modulo->nombre,
            ]),
            'cohorte' => $this->whenLoaded('cohorte', fn () => $this->cohorte ? [
                'id' => $this->cohorte->id,
                'nombre' => $this->cohorte->nombre,
            ] : null),
            'cohorte_id' => $this->cohorte_id,
            'docente' => $this->whenLoaded('docente', fn () => $this->docente ? [
                'id' => $this->docente->id,
                'nombre_completo' => $this->docente->nombre_completo,
            ] : null),
            'docente_id' => $this->docente_id,
            'fecha_inicio' => $this->fecha_inicio?->toDateString(),
            'fecha_fin' => $this->fecha_fin?->toDateString(),
            'cupo_minimo' => $this->cupo_minimo,
            'cupo_maximo' => $this->cupo_maximo,
            'inscritos' => $this->whenHas('vigentes_count', fn () => (int) $this->vigentes_count),
            'enlace_meet' => $this->enlace_meet,
            'estado' => $this->estado->value,
            'estado_etiqueta' => $this->estado->etiqueta(),
            'estado_color' => $this->estado->color(),
            'transiciones' => array_map(fn (EstadoGrupo $estado) => [
                'valor' => $estado->value,
                'etiqueta' => $estado->etiqueta(),
                'color' => $estado->color(),
            ], $this->estado->transicionesPermitidas()),
            'editable' => ! in_array($this->estado, EstadoGrupo::cerrados(), true),
            'horarios' => $this->whenLoaded('horarios', fn () => $this->horarios->map(fn (Horario $horario) => [
                'dia_semana' => $horario->dia_semana->value,
                'dia' => $horario->dia_semana->etiqueta(),
                'hora_inicio' => $horario->horaInicioCorta(),
                'hora_fin' => $horario->horaFinCorta(),
            ])->values()),
            // Ej: "Lun 19:00-21:00, Mie 19:00-21:00" (vacio si no tiene horarios).
            'resumen_horario' => $this->whenLoaded('horarios', fn () => $this->resumenHorario()),
        ];
    }
}
