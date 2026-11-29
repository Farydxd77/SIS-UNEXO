<?php

namespace App\Http\Resources;

use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Models\Matricula;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Matricula vista por el administrador (gestion del Modulo 4): datos del
 * alumno, del grupo y las transiciones de estado que admite.
 *
 * @mixin Matricula
 */
class MatriculaGestionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'estado' => $this->estado->value,
            'estado_etiqueta' => $this->estado->etiqueta(),
            'estado_descripcion' => $this->estado->descripcion(),
            'estado_color' => $this->estado->color(),
            'origen' => $this->origen->value,
            'origen_etiqueta' => $this->origen->etiqueta(),
            'crm_lead_id' => $this->crm_lead_id,
            'nota_final' => $this->nota_final !== null ? (float) $this->nota_final : null,
            'resultado' => $this->resultado?->value,
            'resultado_etiqueta' => $this->resultado?->etiqueta(),
            'resultado_color' => $this->resultado?->color(),
            'motivo_retiro' => $this->motivo_retiro,
            'creada_el' => $this->created_at?->toDateString(),
            'programa_completo' => (bool) ($this->programa_completo ?? false),
            'estudiante' => [
                'id' => $this->estudiante->id,
                'nombre_completo' => $this->estudiante->nombre_completo,
                'documento' => $this->estudiante->documento,
                'email' => $this->estudiante->email,
            ],
            'grupo' => [
                'id' => $this->grupo->id,
                'nombre' => $this->grupo->nombre_completo,
                'estado' => $this->grupo->estado->value,
                'estado_etiqueta' => $this->grupo->estado->etiqueta(),
                'cohorte_id' => $this->grupo->cohorte_id,
            ],
            'acciones' => [
                'activar' => $this->estado->puedePasarA(EstadoMatricula::Activa),
                'anular' => $this->estado->puedePasarA(EstadoMatricula::Anulada),
                'retirar' => $this->estado->puedePasarA(EstadoMatricula::Retirada),
                // RN 4.12: solo anuladas de un grupo cancelado.
                'reubicar' => $this->estado === EstadoMatricula::Anulada
                    && $this->grupo->estado === EstadoGrupo::Cancelado,
            ],
        ];
    }
}
