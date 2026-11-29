<?php

namespace App\Actions\Cohortes;

use App\Actions\Grupos\CambiarEstadoGrupo;
use App\Actions\Grupos\GuardarGrupo;
use App\Enums\EstadoCohorte;
use App\Enums\EstadoGrupo;
use App\Exceptions\ReglaDeNegocioException;
use App\Http\Requests\GrupoDeCohorteRequest;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * "Asignar docentes y Meet": completa docente, enlace y horarios de todos
 * los grupos editables de una cohorte en un solo envio.
 *
 * Cada fila pasa por las mismas reglas que editar un grupo (GrupoRequest).
 * Se guardan en orden dentro de una transaccion: una fila tambien choca con
 * lo que se acaba de guardar arriba, y si alguna falla no se guarda ninguna.
 */
class AsignarGruposDeCohorte
{
    public function __construct(
        private GuardarGrupo $guardar,
        private CambiarEstadoGrupo $cambiarEstado,
    ) {}

    /**
     * Los grupos que todavia se pueden editar (ni finalizados ni cancelados).
     *
     * @return Collection<int, Grupo>
     */
    public function gruposEditables(Cohorte $cohorte): Collection
    {
        return $cohorte->grupos()
            ->whereNotIn('estado', EstadoGrupo::cerrados())
            ->orderBy('fecha_inicio')
            ->orderBy('id')
            ->get();
    }

    /**
     * @param  array<int|string, array<string, mixed>>  $filas  grupo_id => [docente_id, enlace_meet, horarios]
     * @return int Grupos que pasaron a convocatoria.
     *
     * @throws ValidationException con claves "grupos.{id}.{campo}".
     */
    public function ejecutar(Cohorte $cohorte, array $filas, bool $abrirConvocatoria, User $usuario): int
    {
        return DB::transaction(function () use ($cohorte, $filas, $abrirConvocatoria, $usuario) {
            $errores = [];
            $abiertos = 0;

            foreach ($this->gruposEditables($cohorte) as $grupo) {
                $fila = $filas[$grupo->id] ?? [];

                try {
                    $validado = $this->validarFila($grupo, is_array($fila) ? $fila : [], $usuario);
                } catch (ValidationException $e) {
                    foreach ($e->errors() as $campo => $mensajes) {
                        $errores["grupos.{$grupo->id}.{$campo}"] = $mensajes;
                    }

                    continue;
                }

                $this->guardar->actualizar($grupo, $validado->datosGrupo(), $validado->horarios());

                if ($abrirConvocatoria && $grupo->estado === EstadoGrupo::Planificado && $grupo->puedeIrAConvocatoria()) {
                    try {
                        $this->cambiarEstado->ejecutar($grupo, EstadoGrupo::EnConvocatoria);
                        $abiertos++;
                    } catch (ReglaDeNegocioException $e) {
                        $errores["grupos.{$grupo->id}.estado"] = [$e->getMessage()];
                    }
                }
            }

            if ($errores !== []) {
                // Deshace todo: o se guarda la cohorte entera o nada.
                throw ValidationException::withMessages($errores);
            }

            // Con todos sus grupos abiertos, la cohorte tambien sale a convocatoria.
            if ($abrirConvocatoria && $cohorte->estado === EstadoCohorte::Planificado
                && $cohorte->grupos()->where('estado', EstadoGrupo::Planificado)->doesntExist()) {
                $cohorte->update(['estado' => EstadoCohorte::EnConvocatoria]);
            }

            return $abiertos;
        });
    }

    /**
     * La fila trae docente, Meet y horarios; fechas y cupos se conservan del
     * grupo, que en esta pantalla no se tocan.
     *
     * @param  array<string, mixed>  $fila
     */
    private function validarFila(Grupo $grupo, array $fila, User $usuario): GrupoDeCohorteRequest
    {
        $validacion = GrupoDeCohorteRequest::create('/', 'PUT', [
            'cohorte_id' => $grupo->cohorte_id,
            'fecha_inicio' => $grupo->fecha_inicio->toDateString(),
            'fecha_fin' => $grupo->fecha_fin->toDateString(),
            'cupo_minimo' => $grupo->cupo_minimo,
            'cupo_maximo' => $grupo->cupo_maximo,
            'docente_id' => ($fila['docente_id'] ?? null) ?: null,
            'enlace_meet' => $fila['enlace_meet'] ?? null,
            'horarios' => array_values(is_array($fila['horarios'] ?? null) ? $fila['horarios'] : []),
        ]);

        $validacion->paraGrupo($grupo)
            ->setContainer(app())
            ->setRedirector(app('redirect'))
            ->setUserResolver(fn () => $usuario);

        $validacion->validateResolved();

        return $validacion;
    }
}
