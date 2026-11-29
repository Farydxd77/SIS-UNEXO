<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET /api/v1/menu - Menu lateral segun el rol del usuario: solo las
 * opciones (y subpaginas) de config/acceso.php cuyo permiso tiene su rol.
 */
class MenuController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $permisos = $request->user()->clavesPermiso();
        $permitido = fn (?string $permiso) => $permiso === null || in_array($permiso, $permisos, true);

        $items = collect(config('acceso.menu'))
            ->filter(fn (array $item) => $permitido($item['permiso']))
            ->map(fn (array $item) => [
                'texto' => $item['texto'],
                'ruta' => $item['ruta'],
                'icono' => $item['icono'],
                'seccion' => $item['seccion'],
                'hijos' => collect($item['hijos'] ?? [])
                    ->filter(fn (array $hijo) => $permitido($hijo['permiso'] ?? null))
                    ->map(fn (array $hijo) => ['texto' => $hijo['texto'], 'ruta' => $hijo['ruta']])
                    ->values(),
            ])
            ->values();

        return response()->json(['data' => $items]);
    }
}
