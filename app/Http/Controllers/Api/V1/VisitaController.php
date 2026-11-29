<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\RegistrarVisitaRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/**
 * Contador de visitas por pagina (footer de cada vista).
 * El acumulado lo mantiene el trigger trg_contar_visita de PostgreSQL.
 */
class VisitaController extends Controller
{
    /**
     * POST /api/v1/visitas - Publico: tambien cuenta las visitas al login.
     */
    public function store(RegistrarVisitaRequest $request): JsonResponse
    {
        $ruta = $this->normalizar($request->validated('ruta'));

        DB::table('visitas')->insert([
            'ruta' => $ruta,
            'user_id' => auth('sanctum')->id(),
            'ip' => $request->ip(),
            'created_at' => now(),
        ]);

        $total = (int) DB::table('contador_paginas')->where('ruta', $ruta)->value('total');

        return response()->json(['ruta' => $ruta, 'total' => $total], 201);
    }

    /**
     * Agrupa las rutas con ids para contar "la pagina", no cada registro:
     * /cohortes/15/asignar -> /cohortes/:id/asignar.
     */
    private function normalizar(string $ruta): string
    {
        $limpia = '/'.trim((string) parse_url($ruta, PHP_URL_PATH), '/');

        return (string) preg_replace('#/\d+(?=/|$)#', '/:id', $limpia);
    }
}
