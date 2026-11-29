<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET /api/v1/menu - Menu dinamico segun el rol del usuario: solo las
 * opciones de config/acceso.php cuyo permiso tiene su rol.
 */
class MenuController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $permisos = $request->user()->clavesPermiso();

        $items = collect(config('acceso.menu'))
            ->filter(fn (array $item) => in_array($item['permiso'], $permisos, true))
            ->map(fn (array $item) => [
                'texto' => $item['texto'],
                'ruta' => $item['ruta'],
                'icono' => $item['icono'],
                'seccion' => $item['seccion'],
            ])
            ->values();

        return response()->json(['data' => $items]);
    }
}
