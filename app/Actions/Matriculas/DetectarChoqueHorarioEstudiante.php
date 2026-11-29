<?php

namespace App\Actions\Matriculas;

use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Models\Grupo;
use Illuminate\Support\Collection;

/**
 * RN 4.9 - Un estudiante puede cursar varios programas o modulos a la vez
 * (p. ej. Analisis de Datos L-M-V y un modulo suelto M-J), pero no dos
 * cursos que se dictan al mismo tiempo.
 *
 * El grupo nuevo choca con otro grupo del estudiante si:
 *   1. El estudiante tiene una matricula vigente (reservada o activa) en el otro grupo
 *   2. El otro grupo sigue en marcha y sus fechas se solapan con las del nuevo
 *   3. Comparten dia y las horas se solapan
 */
class DetectarChoqueHorarioEstudiante
{
    /**
     * @param  array<int, int>  $gruposExcluidos  Grupos de la misma solicitud (una cohorte se inscribe completa).
     * @return Collection<int, Grupo>
     */
    public function ejecutar(int $userId, Grupo $grupo, array $gruposExcluidos = []): Collection
    {
        $grupo->loadMissing('horarios');

        if ($grupo->horarios->isEmpty() || ! $grupo->fecha_inicio || ! $grupo->fecha_fin) {
            return collect();
        }

        $choques = collect();

        foreach ($grupo->horarios as $horario) {
            Grupo::query()
                ->select('grupos.*')
                ->join('horarios', 'horarios.grupo_id', '=', 'grupos.id')
                ->join('matriculas', 'matriculas.grupo_id', '=', 'grupos.id')
                ->with(['modulo', 'horarios'])
                ->where('matriculas.user_id', $userId)
                ->whereIn('matriculas.estado', EstadoMatricula::vigentes())
                ->whereIn('grupos.estado', EstadoGrupo::vigentesParaChoque())
                ->where('grupos.id', '!=', $grupo->id)
                ->whereNotIn('grupos.id', $gruposExcluidos)
                ->where('grupos.fecha_inicio', '<=', $grupo->fecha_fin)
                ->where('grupos.fecha_fin', '>=', $grupo->fecha_inicio)
                ->where('horarios.dia_semana', $horario->dia_semana)
                ->where('horarios.hora_inicio', '<', $horario->hora_fin)
                ->where('horarios.hora_fin', '>', $horario->hora_inicio)
                ->distinct()
                ->get()
                ->each(fn (Grupo $otro) => $choques->push($otro));
        }

        return $choques->unique('id')->values();
    }

    /**
     * "Python - Grupo A choca con SQL - Grupo B (lunes de 19:00 a 21:00), que ya cursa."
     *
     * @param  Collection<int, Grupo>  $choques
     */
    public function mensaje(Grupo $grupo, Collection $choques): string
    {
        $detalles = $choques->map(function (Grupo $otro) {
            $cuando = $otro->horarios->map(fn ($h) => $h->resumenLargo())->join(' y ');

            return "{$otro->nombre_completo} ({$cuando})";
        })->join('; ');

        return "{$grupo->nombre_completo} choca en horario con {$detalles}, que ya cursa.";
    }
}
