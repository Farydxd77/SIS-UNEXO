<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\SincronizarPermisosRequest;
use App\Http\Requests\StoreRolRequest;
use App\Http\Requests\UpdateRolRequest;
use App\Http\Resources\PermisoResource;
use App\Http\Resources\RolResource;
use App\Models\Permiso;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

/**
 * Roles y matriz de control de acceso (permiso roles.gestionar).
 */
class RolController extends Controller
{
    /**
     * Roles de los que depende el codigo (helpers esAdministrador, esDocente...):
     * no se renombran ni se borran.
     *
     * @var array<int, string>
     */
    public const ROLES_DEL_SISTEMA = [User::ROL_ADMINISTRADOR, User::ROL_DOCENTE, User::ROL_ESTUDIANTE];

    /**
     * GET /api/v1/roles
     */
    public function index(): AnonymousResourceCollection
    {
        return RolResource::collection(Rol::withCount('usuarios')->orderBy('nombre')->get());
    }

    /**
     * GET /api/v1/roles/opciones - Lista corta para selects y filtros.
     */
    public function opciones(): JsonResponse
    {
        return response()->json([
            'data' => Rol::orderBy('nombre')->get(['id', 'nombre'])
                ->map(fn (Rol $rol) => ['id' => $rol->id, 'nombre' => $rol->nombre, 'etiqueta' => $rol->etiqueta()]),
        ]);
    }

    /**
     * POST /api/v1/roles
     */
    public function store(StoreRolRequest $request): JsonResponse
    {
        $rol = Rol::create($request->validated());

        return (new RolResource($rol->loadCount('usuarios')))
            ->additional(['message' => "Rol \"{$rol->nombre}\" creado correctamente."])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * GET /api/v1/roles/{rol}
     */
    public function show(Rol $rol): RolResource
    {
        return new RolResource($rol->loadCount('usuarios')->load('permisos:permisos.id'));
    }

    /**
     * PUT /api/v1/roles/{rol}
     */
    public function update(UpdateRolRequest $request, Rol $rol): RolResource
    {
        $datos = $request->validated();

        if (in_array($rol->nombre, self::ROLES_DEL_SISTEMA, true) && $datos['nombre'] !== $rol->nombre) {
            throw ValidationException::withMessages(['nombre' => 'No se puede renombrar un rol del sistema.']);
        }

        $rol->update($datos);

        return (new RolResource($rol->loadCount('usuarios')))
            ->additional(['message' => "Rol \"{$rol->nombre}\" actualizado correctamente."]);
    }

    /**
     * DELETE /api/v1/roles/{rol} - Solo si nadie lo tiene asignado.
     */
    public function destroy(Rol $rol): JsonResponse
    {
        if (in_array($rol->nombre, self::ROLES_DEL_SISTEMA, true)) {
            return response()->json(['message' => "No se puede borrar el rol \"{$rol->nombre}\": es un rol del sistema."], 409);
        }

        if ($rol->usuarios()->exists()) {
            return response()->json(['message' => "No se puede borrar el rol \"{$rol->nombre}\": hay usuarios que lo tienen asignado."], 409);
        }

        $nombre = $rol->nombre;
        $rol->permisos()->detach();
        $rol->delete();

        return response()->json(['message' => "Rol \"{$nombre}\" eliminado."]);
    }

    /**
     * GET /api/v1/roles/matriz - Permisos agrupados por recurso y permisos de cada rol.
     */
    public function matriz(): JsonResponse
    {
        $recursos = Permiso::orderBy('recurso')->orderBy('clave')->get()
            ->groupBy('recurso')
            ->map(fn ($permisos, string $recurso) => [
                'recurso' => $recurso,
                'permisos' => PermisoResource::collection($permisos->values())->resolve(),
            ])
            ->values();

        $roles = Rol::with('permisos:permisos.id')->withCount('usuarios')->orderBy('nombre')->get();

        return response()->json([
            'recursos' => $recursos,
            'roles' => RolResource::collection($roles)->resolve(),
        ]);
    }

    /**
     * PUT /api/v1/roles/{rol}/permisos - Sincroniza la fila del rol en la matriz.
     */
    public function sincronizarPermisos(SincronizarPermisosRequest $request, Rol $rol): RolResource
    {
        $ids = array_map('intval', $request->validated('permisos', []));

        // Sin esto nadie podria volver a abrir la matriz: el sistema quedaria bloqueado.
        if ($rol->nombre === User::ROL_ADMINISTRADOR) {
            $idGestionRoles = Permiso::where('clave', 'roles.gestionar')->value('id');

            if ($idGestionRoles && ! in_array($idGestionRoles, $ids, true)) {
                throw ValidationException::withMessages([
                    'permisos' => 'El rol administrador debe conservar el permiso "Gestionar roles y la matriz de permisos" para no bloquear el sistema.',
                ]);
            }
        }

        $rol->permisos()->sync($ids);

        return (new RolResource($rol->load('permisos:permisos.id')->loadCount('usuarios')))
            ->additional(['message' => "Permisos del rol \"{$rol->nombre}\" actualizados."]);
    }
}
