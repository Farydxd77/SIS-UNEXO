<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\BitacoraResource;
use App\Models\Bitacora;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

/**
 * Consulta de la bitacora de auditoria (solo lectura).
 */
class BitacoraController extends Controller
{
    /**
     * GET /api/v1/bitacora?evento=&buscar=&desde=&hasta=
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filtros = $request->validate([
            'evento' => ['nullable', 'string', 'in:'.implode(',', self::eventos())],
            'buscar' => ['nullable', 'string', 'max:100'],
            'desde' => ['nullable', 'date'],
            'hasta' => ['nullable', 'date', 'after_or_equal:desde'],
        ], [
            'evento.in' => 'El tipo de evento no es válido.',
            'buscar.max' => 'La búsqueda no puede superar los 100 caracteres.',
            'desde.date' => 'La fecha "desde" no es válida.',
            'hasta.date' => 'La fecha "hasta" no es válida.',
            'hasta.after_or_equal' => 'La fecha "hasta" debe ser igual o posterior a "desde".',
        ]);

        $registros = Bitacora::query()
            ->with('usuario:id,name,apellidos,email')
            ->when($filtros['evento'] ?? null, fn ($q, $evento) => $q->where('evento', $evento))
            ->when($filtros['buscar'] ?? null, function ($q, $texto) {
                $q->where(fn ($w) => $w->where('ip', 'ilike', "%{$texto}%")
                    ->orWhere('email', 'ilike', "%{$texto}%")
                    ->orWhere('recurso', 'ilike', "%{$texto}%"));
            })
            ->when($filtros['desde'] ?? null, fn ($q, $desde) => $q->whereDate('created_at', '>=', $desde))
            ->when($filtros['hasta'] ?? null, fn ($q, $hasta) => $q->whereDate('created_at', '<=', $hasta))
            ->latest('id')
            ->paginate(25);

        return BitacoraResource::collection($registros);
    }

    /**
     * GET /api/v1/bitacora/resumen - Indicadores de seguridad y trafico.
     */
    public function resumen(): JsonResponse
    {
        $desde = now()->subDays(30);

        $porEvento = Bitacora::where('created_at', '>=', $desde)
            ->select('evento', DB::raw('count(*) as total'))
            ->groupBy('evento')
            ->pluck('total', 'evento');

        return response()->json([
            'periodo_dias' => 30,
            'logins_exitosos' => (int) ($porEvento[Bitacora::EVENTO_LOGIN_EXITOSO] ?? 0),
            'logins_fallidos' => (int) ($porEvento[Bitacora::EVENTO_LOGIN_FALLIDO] ?? 0),
            'accesos' => (int) ($porEvento[Bitacora::EVENTO_ACCESO] ?? 0),
            'accesos_denegados' => (int) ($porEvento[Bitacora::EVENTO_ACCESO_DENEGADO] ?? 0),
            'recursos_mas_accedidos' => Bitacora::where('created_at', '>=', $desde)
                ->where('evento', Bitacora::EVENTO_ACCESO)
                ->select('recurso', DB::raw('count(*) as total'))
                ->groupBy('recurso')
                ->orderByDesc('total')
                ->limit(10)
                ->get(),
            'ips_con_mas_fallos' => Bitacora::where('created_at', '>=', $desde)
                ->where('evento', Bitacora::EVENTO_LOGIN_FALLIDO)
                ->select('ip', DB::raw('count(*) as total'))
                ->groupBy('ip')
                ->orderByDesc('total')
                ->limit(10)
                ->get(),
            'paginas_mas_visitadas' => DB::table('contador_paginas')
                ->orderByDesc('total')
                ->limit(10)
                ->get(['ruta', 'total', 'ultima_visita']),
        ]);
    }

    /**
     * @return array<int, string>
     */
    private static function eventos(): array
    {
        return [
            Bitacora::EVENTO_LOGIN_EXITOSO,
            Bitacora::EVENTO_LOGIN_FALLIDO,
            Bitacora::EVENTO_LOGOUT,
            Bitacora::EVENTO_ACCESO,
            Bitacora::EVENTO_ACCESO_DENEGADO,
        ];
    }
}
