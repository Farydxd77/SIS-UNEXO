<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\EstadoCuota;
use App\Enums\EstadoGrupo;
use App\Enums\EstadoMatricula;
use App\Enums\EstadoPago;
use App\Enums\EstadoPlanPago;
use App\Enums\OrigenMatricula;
use App\Enums\TipoMetodoPago;
use App\Http\Controllers\Controller;
use App\Models\Cohorte;
use App\Models\Cuota;
use App\Models\Grupo;
use App\Models\Matricula;
use App\Models\Pago;
use App\Models\Programa;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * CU09 - Reportes: matriculas, pagos e ingresos, y ocupacion de grupos.
 *
 * Cada reporte responde la misma estructura (columnas, filas y resumen)
 * para que la interfaz lo muestre, lo imprima o lo descargue. Con
 * ?formato=csv devuelve el archivo para abrirlo en Excel.
 */
class ReporteController extends Controller
{
    /** Tope de filas por reporte, para no colgar el navegador ni el servidor. */
    private const MAXIMO_FILAS = 5000;

    /**
     * GET /api/v1/reportes/opciones
     *
     * Listas para los filtros de la pantalla de reportes.
     */
    public function opciones(): JsonResponse
    {
        return response()->json([
            'programas' => Programa::orderBy('nombre')->get(['id', 'codigo', 'nombre']),
            'cohortes' => Cohorte::orderByDesc('fecha_inicio')->get(['id', 'programa_id', 'nombre']),
            'estados_matricula' => $this->opcionesDeEnum(EstadoMatricula::cases()),
            'origenes_matricula' => $this->opcionesDeEnum(OrigenMatricula::cases()),
            'estados_pago' => $this->opcionesDeEnum(EstadoPago::cases()),
            'metodos_pago' => $this->opcionesDeEnum(TipoMetodoPago::cases()),
            'estados_grupo' => $this->opcionesDeEnum(EstadoGrupo::cases()),
        ]);
    }

    /**
     * GET /api/v1/reportes/matriculas?desde=&hasta=&programa_id=&cohorte_id=&estado=&origen=&formato=
     */
    public function matriculas(Request $request): JsonResponse|StreamedResponse
    {
        $filtros = $request->validate([
            ...$this->reglasDeFechas(),
            ...$this->reglasDePlanificacion(),
            'estado' => ['nullable', Rule::enum(EstadoMatricula::class)],
            'origen' => ['nullable', Rule::enum(OrigenMatricula::class)],
            'formato' => ['nullable', 'in:json,csv'],
        ], $this->mensajes());

        $matriculas = Matricula::query()
            ->with(['estudiante:id,name,apellidos,documento,email', 'grupo.modulo:id,nombre', 'grupo.cohorte.programa:id,codigo,nombre'])
            ->when($filtros['desde'] ?? null, fn (Builder $q, string $desde) => $q->whereDate('created_at', '>=', $desde))
            ->when($filtros['hasta'] ?? null, fn (Builder $q, string $hasta) => $q->whereDate('created_at', '<=', $hasta))
            ->when($filtros['cohorte_id'] ?? null, fn (Builder $q, int|string $id) => $q->whereHas('grupo', fn (Builder $g) => $g->where('cohorte_id', $id)))
            ->when($filtros['programa_id'] ?? null, fn (Builder $q, int|string $id) => $q->whereHas('grupo.cohorte', fn (Builder $c) => $c->where('programa_id', $id)))
            ->when($filtros['estado'] ?? null, fn (Builder $q, string $estado) => $q->where('estado', $estado))
            ->when($filtros['origen'] ?? null, fn (Builder $q, string $origen) => $q->where('origen', $origen))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(self::MAXIMO_FILAS)
            ->get();

        $filas = $matriculas->map(fn (Matricula $matricula) => [
            'fecha' => $matricula->created_at?->toDateString(),
            'estudiante' => $matricula->estudiante?->nombre_completo,
            'documento' => $matricula->estudiante?->documento,
            'programa' => $matricula->grupo?->cohorte?->programa?->nombre ?? 'Módulo suelto',
            'cohorte' => $matricula->grupo?->cohorte?->nombre ?? '—',
            'grupo' => $matricula->grupo?->nombre_completo,
            'estado' => $matricula->estado->etiqueta(),
            'origen' => $matricula->origen?->etiqueta(),
        ]);

        $resumen = [['etiqueta' => 'Matrículas', 'valor' => $matriculas->count(), 'tipo' => 'numero']];
        foreach (EstadoMatricula::cases() as $estado) {
            $resumen[] = ['etiqueta' => $estado->etiqueta().'s', 'valor' => $matriculas->where('estado', $estado)->count(), 'tipo' => 'numero'];
        }

        return $this->responder($request, 'matriculas', 'Reporte de matrículas', [
            ['clave' => 'fecha', 'titulo' => 'Fecha', 'tipo' => 'fecha'],
            ['clave' => 'estudiante', 'titulo' => 'Estudiante', 'tipo' => 'texto'],
            ['clave' => 'documento', 'titulo' => 'Documento', 'tipo' => 'texto'],
            ['clave' => 'programa', 'titulo' => 'Programa', 'tipo' => 'texto'],
            ['clave' => 'cohorte', 'titulo' => 'Cohorte', 'tipo' => 'texto'],
            ['clave' => 'grupo', 'titulo' => 'Módulo / grupo', 'tipo' => 'texto'],
            ['clave' => 'estado', 'titulo' => 'Estado', 'tipo' => 'texto'],
            ['clave' => 'origen', 'titulo' => 'Origen', 'tipo' => 'texto'],
        ], $filas, $resumen);
    }

    /**
     * GET /api/v1/reportes/pagos?desde=&hasta=&estado=&tipo=&formato=
     *
     * El total recaudado suma solo los pagos aprobados.
     */
    public function pagos(Request $request): JsonResponse|StreamedResponse
    {
        $filtros = $request->validate([
            ...$this->reglasDeFechas(),
            'estado' => ['nullable', Rule::enum(EstadoPago::class)],
            'tipo' => ['nullable', Rule::enum(TipoMetodoPago::class)],
            'formato' => ['nullable', 'in:json,csv'],
        ], $this->mensajes());

        $pagos = Pago::query()
            ->with(['usuario:id,name,apellidos,documento', 'metodoPago', 'cuota:id,numero'])
            ->when($filtros['desde'] ?? null, fn (Builder $q, string $desde) => $q->whereDate('created_at', '>=', $desde))
            ->when($filtros['hasta'] ?? null, fn (Builder $q, string $hasta) => $q->whereDate('created_at', '<=', $hasta))
            ->when($filtros['estado'] ?? null, fn (Builder $q, string $estado) => $q->where('estado', $estado))
            // Los pagos en linea con Stripe no guardan metodo: son con tarjeta.
            ->when($filtros['tipo'] ?? null, fn (Builder $q, string $tipo) => $tipo === TipoMetodoPago::Tarjeta->value
                ? $q->where(fn (Builder $w) => $w->whereNull('metodo_pago_id')->orWhereHas('metodoPago', fn (Builder $m) => $m->where('tipo', $tipo)))
                : $q->whereHas('metodoPago', fn (Builder $m) => $m->where('tipo', $tipo)))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(self::MAXIMO_FILAS)
            ->get();

        $filas = $pagos->map(fn (Pago $pago) => [
            'fecha' => $pago->created_at?->toDateString(),
            'estudiante' => $pago->usuario?->nombre_completo,
            'documento' => $pago->usuario?->documento,
            'concepto' => $pago->concepto,
            'tipo' => $pago->cuota ? 'Cuota '.$pago->cuota->numero : 'Pago único',
            'metodo' => $pago->metodoPago?->tipo->etiqueta() ?? TipoMetodoPago::Tarjeta->etiqueta().' (en línea)',
            'estado' => $pago->estado->etiqueta(),
            'monto' => round((float) $pago->monto, 2),
        ]);

        Cuota::marcarVencidas();
        $cuotasAbiertas = Cuota::whereHas('plan', fn (Builder $q) => $q->where('estado', EstadoPlanPago::Vigente->value))
            ->where('estado', '!=', EstadoCuota::Pagada->value);
        $aprobados = $pagos->where('estado', EstadoPago::Aprobado);

        $resumen = [
            ['etiqueta' => 'Total recaudado', 'valor' => round((float) $aprobados->sum('monto'), 2), 'tipo' => 'moneda'],
            ['etiqueta' => 'Pagos aprobados', 'valor' => $aprobados->count(), 'tipo' => 'numero'],
            ['etiqueta' => 'Pagos rechazados', 'valor' => $pagos->where('estado', EstadoPago::Rechazado)->count(), 'tipo' => 'numero'],
            ['etiqueta' => 'Pendiente en cuotas', 'valor' => round((float) (clone $cuotasAbiertas)->sum('monto'), 2), 'tipo' => 'moneda'],
            ['etiqueta' => 'Cuotas vencidas', 'valor' => (clone $cuotasAbiertas)->where('estado', EstadoCuota::Vencida->value)->count(), 'tipo' => 'numero'],
        ];

        return $this->responder($request, 'pagos', 'Reporte de pagos e ingresos', [
            ['clave' => 'fecha', 'titulo' => 'Fecha', 'tipo' => 'fecha'],
            ['clave' => 'estudiante', 'titulo' => 'Estudiante', 'tipo' => 'texto'],
            ['clave' => 'documento', 'titulo' => 'Documento', 'tipo' => 'texto'],
            ['clave' => 'concepto', 'titulo' => 'Concepto', 'tipo' => 'texto'],
            ['clave' => 'tipo', 'titulo' => 'Tipo', 'tipo' => 'texto'],
            ['clave' => 'metodo', 'titulo' => 'Método', 'tipo' => 'texto'],
            ['clave' => 'estado', 'titulo' => 'Estado', 'tipo' => 'texto'],
            ['clave' => 'monto', 'titulo' => 'Monto (Bs)', 'tipo' => 'moneda'],
        ], $filas, $resumen);
    }

    /**
     * GET /api/v1/reportes/grupos?programa_id=&cohorte_id=&estado=&formato=
     *
     * Ocupacion: inscritos vigentes (reservada + activa) frente al cupo.
     */
    public function grupos(Request $request): JsonResponse|StreamedResponse
    {
        $filtros = $request->validate([
            ...$this->reglasDePlanificacion(),
            'estado' => ['nullable', Rule::enum(EstadoGrupo::class)],
            'formato' => ['nullable', 'in:json,csv'],
        ], $this->mensajes());

        $grupos = Grupo::query()
            ->with(['modulo:id,nombre', 'cohorte.programa:id,codigo,nombre', 'docente:id,name,apellidos', 'horarios'])
            ->conInscritosVigentes()
            ->when($filtros['cohorte_id'] ?? null, fn (Builder $q, int|string $id) => $q->where('cohorte_id', $id))
            ->when($filtros['programa_id'] ?? null, fn (Builder $q, int|string $id) => $q->whereHas('cohorte', fn (Builder $c) => $c->where('programa_id', $id)))
            ->when($filtros['estado'] ?? null, fn (Builder $q, string $estado) => $q->where('estado', $estado))
            ->orderByDesc('fecha_inicio')
            ->orderBy('id')
            ->limit(self::MAXIMO_FILAS)
            ->get();

        $filas = $grupos->map(fn (Grupo $grupo) => [
            'programa' => $grupo->cohorte?->programa?->nombre ?? 'Módulo suelto',
            'cohorte' => $grupo->cohorte?->nombre ?? '—',
            'grupo' => $grupo->nombre_completo,
            'docente' => $grupo->docente?->nombre_completo ?? 'Sin asignar',
            'horario' => $grupo->resumenHorario() ?: 'Sin horario',
            'fecha_inicio' => $grupo->fecha_inicio?->toDateString(),
            'estado' => $grupo->estado->etiqueta(),
            'cupo_maximo' => $grupo->cupo_maximo,
            'inscritos' => (int) $grupo->inscritos_vigentes_count,
            'libres' => $grupo->cuposDisponibles(),
            'ocupacion' => $grupo->cupo_maximo ? round($grupo->inscritos_vigentes_count * 100 / $grupo->cupo_maximo, 1) : null,
        ]);

        $conCupo = $filas->whereNotNull('cupo_maximo');
        $cupoTotal = (int) $conCupo->sum('cupo_maximo');
        $inscritosConCupo = (int) $conCupo->sum(fn (array $fila) => min($fila['inscritos'], $fila['cupo_maximo']));

        $resumen = [
            ['etiqueta' => 'Grupos', 'valor' => $filas->count(), 'tipo' => 'numero'],
            ['etiqueta' => 'Inscritos vigentes', 'valor' => (int) $filas->sum('inscritos'), 'tipo' => 'numero'],
            ['etiqueta' => 'Cupo total', 'valor' => $cupoTotal, 'tipo' => 'numero'],
            ['etiqueta' => 'Lugares libres', 'valor' => (int) $filas->sum('libres'), 'tipo' => 'numero'],
            ['etiqueta' => 'Ocupación general', 'valor' => $cupoTotal > 0 ? round($inscritosConCupo * 100 / $cupoTotal, 1) : 0, 'tipo' => 'porcentaje'],
        ];

        return $this->responder($request, 'grupos', 'Reporte de ocupación de grupos', [
            ['clave' => 'programa', 'titulo' => 'Programa', 'tipo' => 'texto'],
            ['clave' => 'cohorte', 'titulo' => 'Cohorte', 'tipo' => 'texto'],
            ['clave' => 'grupo', 'titulo' => 'Módulo / grupo', 'tipo' => 'texto'],
            ['clave' => 'docente', 'titulo' => 'Docente', 'tipo' => 'texto'],
            ['clave' => 'horario', 'titulo' => 'Horario', 'tipo' => 'texto'],
            ['clave' => 'fecha_inicio', 'titulo' => 'Inicio', 'tipo' => 'fecha'],
            ['clave' => 'estado', 'titulo' => 'Estado', 'tipo' => 'texto'],
            ['clave' => 'cupo_maximo', 'titulo' => 'Cupo', 'tipo' => 'numero'],
            ['clave' => 'inscritos', 'titulo' => 'Inscritos', 'tipo' => 'numero'],
            ['clave' => 'libres', 'titulo' => 'Libres', 'tipo' => 'numero'],
            ['clave' => 'ocupacion', 'titulo' => 'Ocupación', 'tipo' => 'porcentaje'],
        ], $filas, $resumen);
    }

    /**
     * JSON para la pantalla o CSV (separado por ";" y con BOM) para Excel.
     *
     * @param  array<int, array{clave: string, titulo: string, tipo: string}>  $columnas
     * @param  Collection<int, array<string, mixed>>  $filas
     * @param  array<int, array{etiqueta: string, valor: int|float, tipo: string}>  $resumen
     */
    private function responder(Request $request, string $nombre, string $titulo, array $columnas, Collection $filas, array $resumen): JsonResponse|StreamedResponse
    {
        if ($request->query('formato') === 'csv') {
            return response()->streamDownload(function () use ($titulo, $columnas, $filas, $resumen) {
                $salida = fopen('php://output', 'w');
                fwrite($salida, "\xEF\xBB\xBF");
                fputcsv($salida, [$titulo.' - UNEXO'], ';', escape: '');
                fputcsv($salida, ['Generado el '.now()->format('d/m/Y H:i')], ';', escape: '');
                fputcsv($salida, [], ';', escape: '');
                fputcsv($salida, array_column($columnas, 'titulo'), ';', escape: '');
                foreach ($filas as $fila) {
                    fputcsv($salida, array_map(fn (array $columna) => $this->valorCsv($fila[$columna['clave']] ?? null, $columna['tipo']), $columnas), ';', escape: '');
                }
                fputcsv($salida, [], ';', escape: '');
                foreach ($resumen as $dato) {
                    fputcsv($salida, [$dato['etiqueta'], $this->valorCsv($dato['valor'], $dato['tipo'])], ';', escape: '');
                }
                fclose($salida);
            }, "reporte-{$nombre}-".now()->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
        }

        return response()->json([
            'titulo' => $titulo,
            'generado_en' => now()->toIso8601String(),
            'limite' => self::MAXIMO_FILAS,
            'columnas' => $columnas,
            'filas' => $filas->values(),
            'resumen' => $resumen,
        ]);
    }

    /** Numeros con coma decimal, como los espera Excel en espanol. */
    private function valorCsv(mixed $valor, string $tipo): string
    {
        if ($valor === null) {
            return '';
        }

        return match ($tipo) {
            'moneda' => number_format((float) $valor, 2, ',', ''),
            'porcentaje' => str_replace('.', ',', (string) $valor).' %',
            'fecha' => date('d/m/Y', strtotime((string) $valor)),
            default => (string) $valor,
        };
    }

    /**
     * @param  array<int, EstadoMatricula|OrigenMatricula|EstadoPago|TipoMetodoPago|EstadoGrupo>  $casos
     * @return array<int, array{valor: string, texto: string}>
     */
    private function opcionesDeEnum(array $casos): array
    {
        return array_map(fn ($caso) => ['valor' => $caso->value, 'texto' => $caso->etiqueta()], $casos);
    }

    /**
     * @return array<string, array<int, string>>
     */
    private function reglasDeFechas(): array
    {
        return [
            'desde' => ['nullable', 'date'],
            'hasta' => ['nullable', 'date', 'after_or_equal:desde'],
        ];
    }

    /**
     * @return array<string, array<int, string>>
     */
    private function reglasDePlanificacion(): array
    {
        return [
            'programa_id' => ['nullable', 'integer', 'exists:programas,id'],
            'cohorte_id' => ['nullable', 'integer', 'exists:cohortes,id'],
        ];
    }

    /**
     * @return array<string, string>
     */
    private function mensajes(): array
    {
        return [
            'desde.date' => 'La fecha "desde" no es válida.',
            'hasta.date' => 'La fecha "hasta" no es válida.',
            'hasta.after_or_equal' => 'La fecha "hasta" debe ser igual o posterior a "desde".',
            'programa_id.exists' => 'El programa no existe.',
            'cohorte_id.exists' => 'La cohorte no existe.',
            'estado' => 'El estado no es válido.',
            'origen' => 'El origen no es válido.',
            'tipo' => 'El método de pago no es válido.',
            'formato.in' => 'El formato debe ser json o csv.',
        ];
    }
}
