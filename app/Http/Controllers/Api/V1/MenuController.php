<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\MenuItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET /api/v1/menu - Menu dinamico armado desde la base de datos con los
 * permisos que la matriz RBAC concede a los roles del usuario.
 */
class MenuController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $items = MenuItem::visiblesCon($request->user()->clavesPermiso())
            ->get(['texto', 'ruta', 'icono', 'seccion']);

        return response()->json(['data' => $items]);
    }
}
