<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

/**
 * Matriz de acceso en la API. Uso en rutas:
 *
 *   Route::middleware('permiso:usuarios.gestionar')
 *   Route::middleware('permiso:pagos.propios,pagos.gestionar')   // cualquiera de los dos
 */
class VerificarPermiso
{
    public function handle(Request $request, Closure $next, string ...$permisos): Response
    {
        $usuario = $request->user();

        if (! $usuario) {
            abort(401, 'Debes iniciar sesión.');
        }

        // Una cuenta desactivada no opera aunque conserve un token vivo.
        if (! $usuario->activo) {
            $token = $usuario->currentAccessToken();
            if ($token instanceof PersonalAccessToken) {
                $token->delete();
            }
            abort(401, 'Tu cuenta está desactivada.');
        }

        foreach ($permisos as $permiso) {
            if ($usuario->tienePermiso($permiso)) {
                return $next($request);
            }
        }

        abort(403, 'No tienes permiso para acceder a este recurso.');
    }
}
