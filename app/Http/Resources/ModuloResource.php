<?php

namespace App\Http\Resources;

use App\Enums\EstadoComercial;
use App\Models\Grupo;
use App\Models\Modulo;
use App\Models\Programa;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Modulo del catalogo tal como lo gestiona el administrador.
 *
 * @mixin Modulo
 */
class ModuloResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'codigo' => $this->codigo,
            'nombre' => $this->nombre,
            'descripcion' => $this->descripcion,
            'requisitos' => $this->requisitos,
            'temario' => $this->temario,
            'horas' => $this->horas,
            'precio' => $this->precio === null ? null : (float) $this->precio,
            'se_oferta_por_separado' => (bool) $this->se_oferta_por_separado,
            'estado_comercial' => $this->estado_comercial->value,
            'estado_etiqueta' => $this->estado_comercial->etiqueta(),
            'estado_color' => $this->estado_comercial->color(),
            'transiciones' => array_map(
                fn (EstadoComercial $estado) => ['valor' => $estado->value, 'etiqueta' => $estado->etiqueta(), 'color' => $estado->color()],
                $this->estado_comercial->transicionesPermitidas(),
            ),
            'datos_faltantes' => $this->datosFaltantes(),
            // Solo dentro de un programa: posicion y si ya tiene inscritos (RN 2.8).
            'orden' => $this->whenPivotLoaded('programa_modulo', fn () => $this->pivot->orden),
            'tiene_inscritos' => $this->whenHas('tiene_inscritos'),
            'programas_count' => $this->whenCounted('programas'),
            'grupos_count' => $this->whenCounted('grupos'),
            'programas' => $this->whenLoaded('programas', fn () => $this->programas->map(fn (Programa $programa) => [
                'id' => $programa->id,
                'codigo' => $programa->codigo,
                'nombre' => $programa->nombre,
                'estado_comercial' => $programa->estado_comercial->value,
                'estado_etiqueta' => $programa->estado_comercial->etiqueta(),
                'orden' => $programa->pivot->orden,
            ])->values()),
            'grupos' => $this->whenLoaded('grupos', fn () => $this->grupos->map(fn (Grupo $grupo) => [
                'id' => $grupo->id,
                'version' => $grupo->version,
                'estado_etiqueta' => $grupo->estado->etiqueta(),
                'estado_color' => $grupo->estado->color(),
                'fecha_inicio' => $grupo->fecha_inicio?->format('d/m/Y'),
                'fecha_fin' => $grupo->fecha_fin?->format('d/m/Y'),
                'docente' => $grupo->docente?->nombre_completo,
                'horario' => $grupo->relationLoaded('horarios') ? $grupo->resumenHorario() : '',
            ])->values()),
        ];
    }
}
