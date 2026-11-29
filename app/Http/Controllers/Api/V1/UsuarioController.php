<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Http\Resources\UsuarioResource;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * MODULO 1 - Gestion de usuarios via API (permiso usuarios.gestionar).
 * Reutiliza los Form Requests y las reglas de negocio de la version web.
 */
class UsuarioController extends Controller
{
    /**
     * GET /api/v1/usuarios?buscar=&rol=&estado=&page=
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filtros = $request->validate([
            'buscar' => ['nullable', 'string', 'max:100'],
            'rol' => ['nullable', 'integer', 'exists:roles,id'],
            'estado' => ['nullable', 'in:0,1'],
        ], [
            'buscar.max' => 'La búsqueda no puede superar los 100 caracteres.',
            'rol.integer' => 'El rol seleccionado no es válido.',
            'rol.exists' => 'El rol seleccionado no existe.',
            'estado.in' => 'El estado debe ser activo o inactivo.',
        ]);

        $usuarios = User::query()
            ->with('roles')
            ->when($filtros['buscar'] ?? null, function ($query, string $buscar) {
                $query->where(function ($q) use ($buscar) {
                    $q->whereLike('name', "%{$buscar}%")
                        ->orWhereLike('apellidos', "%{$buscar}%")
                        ->orWhereLike('documento', "%{$buscar}%")
                        ->orWhereLike('email', "%{$buscar}%")
                        ->orWhereLike('correo_institucional', "%{$buscar}%");
                });
            })
            ->when($filtros['rol'] ?? null, fn ($query, $rolId) => $query->whereHas('roles', fn ($q) => $q->where('roles.id', $rolId)))
            ->when(isset($filtros['estado']), fn ($query) => $query->where('activo', $filtros['estado'] === '1'))
            ->orderBy('apellidos')
            ->orderBy('name')
            ->paginate(15);

        return UsuarioResource::collection($usuarios);
    }

    /**
     * POST /api/v1/usuarios
     */
    public function store(StoreUserRequest $request): JsonResponse
    {
        $datos = $request->validated();
        $roles = $datos['roles'];
        unset($datos['roles']);

        // RN 1.7: la contrasena que carga el admin es temporal.
        $datos['debe_cambiar_password'] = true;

        $usuario = User::create($datos);
        $usuario->roles()->sync($roles);

        return (new UsuarioResource($usuario->load('roles')))
            ->additional(['message' => "Usuario \"{$usuario->nombre_completo}\" creado. Deberá cambiar su contraseña al primer ingreso."])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * GET /api/v1/usuarios/{usuario}
     */
    public function show(User $usuario): UsuarioResource
    {
        return new UsuarioResource($usuario->load('roles')->loadCount(['gruposComoDocente', 'matriculas']));
    }

    /**
     * PUT /api/v1/usuarios/{usuario}
     */
    public function update(UpdateUserRequest $request, User $usuario): UsuarioResource
    {
        $datos = $request->validated();
        $roles = $datos['roles'];
        unset($datos['roles']);

        if (blank($datos['password'] ?? null)) {
            unset($datos['password']);
        } else {
            $datos['debe_cambiar_password'] = true;
        }

        // RN 1.4: el admin no puede desactivarse a si mismo.
        if (! $datos['activo'] && $usuario->is($request->user())) {
            throw ValidationException::withMessages(['activo' => 'No puedes desactivar tu propia cuenta.']);
        }

        // RN 1.5: no dejar el sistema sin administradores activos.
        if ($this->violaReglaUltimoAdmin($usuario, $roles, $datos['activo'])) {
            throw ValidationException::withMessages([
                'roles' => 'No se puede quitar el rol de administrador ni desactivar al último administrador activo del sistema.',
            ]);
        }

        $usuario->update($datos);
        $usuario->roles()->sync($roles);

        return (new UsuarioResource($usuario->load('roles')))
            ->additional(['message' => "Usuario \"{$usuario->nombre_completo}\" actualizado."]);
    }

    /**
     * POST /api/v1/usuarios/{usuario}/desactivar - RN 1.6: la baja es logica.
     */
    public function desactivar(Request $request, User $usuario): JsonResponse
    {
        if ($usuario->is($request->user())) {
            return response()->json(['message' => 'No puedes desactivar tu propia cuenta.'], 409);
        }

        if ($usuario->activo && $usuario->esAdministrador() && User::otrosAdministradoresActivos($usuario->id) === 0) {
            return response()->json(['message' => 'No se puede desactivar al último administrador activo del sistema.'], 409);
        }

        $usuario->update(['activo' => false]);
        // Una cuenta desactivada pierde sus sesiones abiertas en la API.
        $usuario->tokens()->delete();

        return (new UsuarioResource($usuario->load('roles')))
            ->additional(['message' => "Usuario \"{$usuario->nombre_completo}\" desactivado. Su historial se conserva."])
            ->response();
    }

    /**
     * POST /api/v1/usuarios/{usuario}/activar
     */
    public function activar(User $usuario): UsuarioResource
    {
        $usuario->update(['activo' => true]);

        return (new UsuarioResource($usuario->load('roles')))
            ->additional(['message' => "Usuario \"{$usuario->nombre_completo}\" reactivado."]);
    }

    /**
     * POST /api/v1/usuarios/{usuario}/restablecer-password
     * Genera una contrasena temporal que se muestra una sola vez al admin.
     */
    public function restablecerPassword(User $usuario): JsonResponse
    {
        $temporal = Str::password(10, symbols: false);

        $usuario->update([
            'password' => $temporal,
            'debe_cambiar_password' => true,
        ]);

        return response()->json([
            'message' => "Contraseña restablecida para {$usuario->nombre_completo}. Comunícale la contraseña temporal.",
            'password_temporal' => $temporal,
        ]);
    }

    /**
     * True si la operacion dejaria al sistema sin ningun administrador activo.
     *
     * @param  array<int, int|string>  $rolesNuevos
     */
    private function violaReglaUltimoAdmin(User $usuario, array $rolesNuevos, bool $activo): bool
    {
        if (! $usuario->esAdministrador()) {
            return false;
        }

        $idAdmin = Rol::where('nombre', User::ROL_ADMINISTRADOR)->value('id');
        $sigueSiendoAdmin = in_array((string) $idAdmin, array_map('strval', $rolesNuevos), true);

        if ($sigueSiendoAdmin && $activo) {
            return false;
        }

        return User::otrosAdministradoresActivos($usuario->id) === 0;
    }
}
