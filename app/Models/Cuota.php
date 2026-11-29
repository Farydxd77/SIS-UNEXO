<?php

namespace App\Models;

use App\Enums\EstadoCuota;
use Database\Factories\CuotaFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Cuota de un plan de pagos.
 */
#[Fillable(['plan_pago_id', 'numero', 'monto', 'fecha_vencimiento', 'estado', 'pagada_en'])]
class Cuota extends Model
{
    /** @use HasFactory<CuotaFactory> */
    use HasFactory;

    protected $table = 'cuotas';

    protected function casts(): array
    {
        return [
            'numero' => 'integer',
            'monto' => 'decimal:2',
            'fecha_vencimiento' => 'date',
            'estado' => EstadoCuota::class,
            'pagada_en' => 'datetime',
        ];
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(PlanPago::class, 'plan_pago_id');
    }

    public function estaPagada(): bool
    {
        return $this->estado === EstadoCuota::Pagada;
    }

    /**
     * Pasa a "vencida" las cuotas pendientes cuya fecha ya paso.
     * Se ejecuta antes de leer cuotas para que el estado siempre este al dia.
     */
    public static function marcarVencidas(): int
    {
        return self::query()
            ->where('estado', EstadoCuota::Pendiente->value)
            ->whereDate('fecha_vencimiento', '<', today())
            ->update(['estado' => EstadoCuota::Vencida->value]);
    }
}
