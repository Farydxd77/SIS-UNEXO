<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\EstadoGrupo;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\BuscarApiRequest;
use App\Models\Cohorte;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\Modulo;
use App\Models\Programa;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

/**
 * Busqueda global del header. Cada grupo de resultados solo aparece si el
 * usuario tiene el permiso correspondiente de la matriz RBAC.
 */
class BusquedaController extends Controller
{
    private const POR_GRUPO = 5;

    /**
     * GET /api/v1/buscar?q=
     */
    public function __invoke(BuscarApiRequest $request): JsonResponse
    {
        $texto = $request->validated('q');
        $patron = '%'.addcslashes($texto, '%_\\').'%';
        /** @var User $usuario */
        $usuario = $request->user();
        $gestionaCatalogo = $usuario->tienePermiso('catalogo.gestionar');

        $grupos = [];

        if ($usuario->tienePermiso('oferta.ver') || $gestionaCatalogo) {
            $grupos[] = $this->grupo('programa', 'Programas', $this->programas($patron, $gestionaCatalogo));
            $grupos[] = $this->grupo('modulo', 'Módulos', $this->modulos($patron, $gestionaCatalogo));
        }

        if ($usuario->tienePermiso('usuarios.gestionar')) {
            $grupos[] = $this->grupo('usuario', 'Usuarios', $this->usuarios($patron));
        }

        if ($usuario->tienePermiso('cohortes.gestionar')) {
            $grupos[] = $this->grupo('cohorte', 'Cohortes', $this->cohortes($patron));
            $grupos[] = $this->grupo('grupo', 'Grupos', $this->gruposDeModulo($patron));
        }

        if ($usuario->tienePermiso('matriculas.gestionar')) {
            $grupos[] = $this->grupo('matricula', 'Matrículas', $this->matriculas($patron));
        }

        $grupos = array_values(array_filter($grupos, fn (array $grupo) => $grupo['resultados'] !== []));

        return response()->json([
            'consulta' => $texto,
            'total' => array_sum(array_map(fn (array $grupo) => count($grupo['resultados']), $grupos)),
            'grupos' => $grupos,
        ]);
    }

    /**
     * @param  array<int, array{tipo: string, titulo: string, subtitulo: ?string, ruta: string}>  $resultados
     * @return array{tipo: string, etiqueta: string, resultados: array<int, array{tipo: string, titulo: string, subtitulo: ?string, ruta: string}>}
     */
    private function grupo(string $tipo, string $etiqueta, array $resultados): array
    {
        return ['tipo' => $tipo, 'etiqueta' => $etiqueta, 'resultados' => $resultados];
    }

    /**
     * @return array{tipo: string, titulo: string, subtitulo: ?string, ruta: string}
     */
    private function resultado(string $tipo, string $titulo, ?string $subtitulo, string $ruta): array
    {
        return ['tipo' => $tipo, 'titulo' => $titulo, 'subtitulo' => $subtitulo, 'ruta' => $ruta];
    }

    /**
     * Quien gestiona el catalogo ve todos los programas; el resto, solo los abiertos.
     *
     * @return array<int, array{tipo: string, titulo: string, subtitulo: ?string, ruta: string}>
     */
    private function programas(string $patron, bool $gestionaCatalogo): array
    {
        return Programa::query()
            ->unless($gestionaCatalogo, fn (Builder $q) => $q->abiertos())
            ->where(fn (Builder $q) => $q->where('nombre', 'ilike', $patron)->orWhere('codigo', 'ilike', $patron))
            ->orderBy('nombre')
            ->limit(self::POR_GRUPO)
            ->get()
            ->map(fn (Programa $programa) => $this->resultado(
                'programa',
                $programa->nombre,
                $programa->codigo.' · '.$programa->estado_comercial->etiqueta(),
                $gestionaCatalogo ? "/catalogo/programas/{$programa->id}" : '/oferta',
            ))
            ->all();
    }

    /**
     * @return array<int, array{tipo: string, titulo: string, subtitulo: ?string, ruta: string}>
     */
    private function modulos(string $patron, bool $gestionaCatalogo): array
    {
        return Modulo::query()
            ->unless($gestionaCatalogo, fn (Builder $q) => $q->abiertos())
            ->where(fn (Builder $q) => $q->where('nombre', 'ilike', $patron)->orWhere('codigo', 'ilike', $patron))
            ->orderBy('nombre')
            ->limit(self::POR_GRUPO)
            ->get()
            ->map(fn (Modulo $modulo) => $this->resultado(
                'modulo',
                $modulo->nombre,
                $modulo->codigo.' · '.$modulo->horas.' h',
                $gestionaCatalogo ? "/catalogo/modulos/{$modulo->id}" : '/oferta',
            ))
            ->all();
    }

    /**
     * @return array<int, array{tipo: string, titulo: string, subtitulo: ?string, ruta: string}>
     */
    private function usuarios(string $patron): array
    {
        return User::query()
            ->with('roles:id,nombre')
            ->where(fn (Builder $q) => $q->where('name', 'ilike', $patron)
                ->orWhere('apellidos', 'ilike', $patron)
                ->orWhere('email', 'ilike', $patron)
                ->orWhere('documento', 'ilike', $patron)
                ->orWhereRaw("concat_ws(' ', name, apellidos) ilike ?", [$patron]))
            ->orderBy('name')
            ->limit(self::POR_GRUPO)
            ->get()
            ->map(fn (User $usuario) => $this->resultado(
                'usuario',
                $usuario->nombre_completo,
                $usuario->email.($usuario->roles->isNotEmpty() ? ' · '.$usuario->roles->pluck('nombre')->join(', ') : ''),
                '/usuarios?buscar='.rawurlencode($usuario->email),
            ))
            ->all();
    }

    /**
     * @return array<int, array{tipo: string, titulo: string, subtitulo: ?string, ruta: string}>
     */
    private function cohortes(string $patron): array
    {
        return Cohorte::query()
            ->with('programa:id,nombre')
            ->where(fn (Builder $q) => $q->where('nombre', 'ilike', $patron)
                ->orWhereHas('programa', fn (Builder $p) => $p->where('nombre', 'ilike', $patron)->orWhere('codigo', 'ilike', $patron)))
            ->latest('fecha_inicio')
            ->limit(self::POR_GRUPO)
            ->get()
            ->map(fn (Cohorte $cohorte) => $this->resultado(
                'cohorte',
                $cohorte->nombre,
                ($cohorte->programa?->nombre ?? 'Sin programa').' · '.$cohorte->estado->etiqueta(),
                "/cohortes/{$cohorte->id}",
            ))
            ->all();
    }

    /**
     * @return array<int, array{tipo: string, titulo: string, subtitulo: ?string, ruta: string}>
     */
    private function gruposDeModulo(string $patron): array
    {
        return Grupo::query()
            ->with('modulo:id,nombre,codigo')
            ->whereHas('modulo', fn (Builder $q) => $q->where('nombre', 'ilike', $patron)->orWhere('codigo', 'ilike', $patron))
            ->orderByRaw('case when estado in (?, ?) then 1 else 0 end', [EstadoGrupo::Finalizado->value, EstadoGrupo::Cancelado->value])
            ->latest('fecha_inicio')
            ->limit(self::POR_GRUPO)
            ->get()
            ->map(fn (Grupo $grupo) => $this->resultado(
                'grupo',
                $grupo->nombre_completo,
                $grupo->modulo->codigo.' · '.$grupo->estado->etiqueta(),
                "/grupos/{$grupo->id}",
            ))
            ->all();
    }

    /**
     * @return array<int, array{tipo: string, titulo: string, subtitulo: ?string, ruta: string}>
     */
    private function matriculas(string $patron): array
    {
        return Matricula::query()
            ->with(['estudiante:id,name,apellidos,email', 'grupo:id,modulo_id,version', 'grupo.modulo:id,nombre'])
            ->where(fn (Builder $q) => $q
                ->whereHas('estudiante', fn (Builder $e) => $e->where('name', 'ilike', $patron)
                    ->orWhere('apellidos', 'ilike', $patron)
                    ->orWhere('email', 'ilike', $patron))
                ->orWhereHas('grupo.modulo', fn (Builder $m) => $m->where('nombre', 'ilike', $patron)))
            ->latest('id')
            ->limit(self::POR_GRUPO)
            ->get()
            ->map(fn (Matricula $matricula) => $this->resultado(
                'matricula',
                ($matricula->estudiante?->nombre_completo ?? 'Estudiante').' — '.($matricula->grupo?->modulo?->nombre ?? 'Módulo'),
                $matricula->estado->etiqueta(),
                '/matriculas?buscar='.rawurlencode($matricula->estudiante?->email ?? ''),
            ))
            ->all();
    }
}
