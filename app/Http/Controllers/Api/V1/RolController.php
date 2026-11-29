<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreRolRequest;
use App\Http\Requests\UpdateRolRequest;
use App\Http\Resources\RolResource;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

/**
 * Roles (permiso roles.gestionar). La matriz de acceso esta en config/acceso.php.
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
     * GET /api/v1/roles/opciones - Lista corta para filtros y para los radios del formulario de usuario.
     */
    public function opciones(): JsonResponse
    {
        return response()->json([
            'data' => Rol::orderBy('nombre')->get(['id', 'nombre', 'descripcion'])
                ->map(fn (Rol $rol) => ['id' => $rol->id, 'nombre' => $rol->nombre, 'etiqueta' => $rol->etiqueta(), 'descripcion' => $rol->descripcion]),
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
        return new RolResource($rol->loadCount('usuarios'));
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
        $rol->delete();

        return response()->json(['message' => "Rol \"{$nombre}\" eliminado."]);
    }

    /**
     * GET /api/v1/roles/matriz - Matriz de acceso (solo lectura): permisos
     * agrupados por recurso y las claves que tiene cada rol, segun
     * config/acceso.php.
     */
    public function matriz(): JsonResponse
    {
        $recursos = collect(config('acceso.permisos'))
            ->map(fn (array $permiso, string $clave) => ['clave' => $clave, 'nombre' => $permiso[0], 'recurso' => $permiso[1]])
            ->groupBy('recurso')
            ->map(fn ($permisos, string $recurso) => ['recurso' => $recurso, 'permisos' => $permisos->values()])
            ->values();

        $roles = Rol::withCount('usuarios')->orderBy('nombre')->get();

        return response()->json([
            'recursos' => $recursos,
            'roles' => RolResource::collection($roles)->resolve(),
        ]);
    }
}
