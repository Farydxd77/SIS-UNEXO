<?php

namespace App\Http\Middleware;

use App\Models\Bitacora;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Registra en la bitacora cada acceso a un recurso de la API, con su
 * codigo HTTP. Los 401/403 quedan como "acceso_denegado".
 * Se ejecuta en terminate(): no retrasa la respuesta al usuario.
 */
class RegistrarAccesoBitacora
{
    /** Rutas que ya se registran por su cuenta o que solo generarian ruido. */
    private const IGNORADAS = ['api.v1.auth.login', 'api.v1.auth.logout', 'api.v1.visitas.store'];

    public function handle(Request $request, Closure $next): Response
    {
        return $next($request);
    }

    public function terminate(Request $request, Response $response): void
    {
        $nombreRuta = $request->route()?->getName();

        if ($request->isMethod('OPTIONS') || in_array($nombreRuta, self::IGNORADAS, true)) {
            return;
        }

        $codigo = $response->getStatusCode();

        Bitacora::registrar(
            in_array($codigo, [401, 403], true) ? Bitacora::EVENTO_ACCESO_DENEGADO : Bitacora::EVENTO_ACCESO,
            $request,
            ['user_id' => $request->user()?->id, 'codigo_estado' => $codigo],
        );
    }
}
