<?php

namespace App\Actions\Catalogo;

use App\Models\Modulo;
use App\Models\Programa;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Deja el programa con exactamente estos modulos y en este orden
 * (estructura programa_modulo). Los elementos con id son modulos existentes;
 * los demas se crean en borrador. cantidad_modulos se deduce de la lista.
 */
class SincronizarModulosDelPrograma
{
    /**
     * @param  array<int, array{id?: int|null, codigo?: string|null, nombre?: string|null, horas?: int|string|null, precio?: float|string|null}>  $modulos
     *
     * @throws ValidationException
     */
    public function ejecutar(Programa $programa, array $modulos): void
    {
        // validated() arma el arreglo regla por regla y puede desordenar los
        // indices; el orden del programa es el de la lista enviada.
        $modulos = collect($modulos)->sortKeys()->values();
        $conservados = $modulos->pluck('id')->filter()->all();

        // RN 2.8: no se quita un modulo que ya tiene alumnos inscritos.
        $conInscritos = $this->modulosConInscritos($programa);
        $bloqueado = $programa->modulos()
            ->whereNotIn('modulos.id', $conservados)
            ->get()
            ->first(fn (Modulo $modulo) => in_array($modulo->id, $conInscritos, true));

        if ($bloqueado) {
            throw ValidationException::withMessages([
                'modulos' => "No se puede quitar \"{$bloqueado->nombre}\": ya hay alumnos inscritos en sus grupos dentro de este programa.",
            ]);
        }

        DB::transaction(function () use ($programa, $modulos) {
            // Se quitan todos primero: reordenar en sitio chocaria con el
            // unique(programa_id, orden).
            $programa->modulos()->detach();

            foreach ($modulos as $posicion => $item) {
                $moduloId = $item['id']
                    ?? Modulo::create(Arr::only($item, ['codigo', 'nombre', 'horas', 'precio']))->id;

                $programa->modulos()->attach($moduloId, ['orden' => $posicion + 1]);
            }

            $programa->update(['cantidad_modulos' => max(1, $modulos->count())]);
        });
    }

    /**
     * RN 2.8: ids de los modulos con alumnos inscritos en sus grupos dentro de este programa.
     *
     * @return list<int>
     */
    public function modulosConInscritos(Programa $programa): array
    {
        return DB::table('matriculas')
            ->join('grupos', 'grupos.id', '=', 'matriculas.grupo_id')
            ->whereIn('grupos.cohorte_id', $programa->cohortes()->select('id'))
            ->distinct()
            ->pluck('grupos.modulo_id')
            ->map(fn (mixed $id) => (int) $id)
            ->values()
            ->all();
    }
}
