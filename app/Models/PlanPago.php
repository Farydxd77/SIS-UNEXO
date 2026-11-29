<?php

namespace App\Models;

use App\Enums\EstadoCuota;
use App\Enums\EstadoPlanPago;
use Database\Factories\PlanPagoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Plan de pagos en cuotas mensuales de un usuario.
 */
#[Fillable([
    'user_id', 'matricula_id', 'concepto', 'monto_total', 'cantidad_cuotas',
    'frecuencia', 'fecha_inicio', 'estado',
])]
class PlanPago extends Model
{
    /** @use HasFactory<PlanPagoFactory> */
    use HasFactory;

    public const FRECUENCIA_MENSUAL = 'mensual';

    protected $table = 'planes_pago';

    protected function casts(): array
    {
        return [
            'monto_total' => 'decimal:2',
            'cantidad_cuotas' => 'integer',
            'fecha_inicio' => 'date',
            'estado' => EstadoPlanPago::class,
        ];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function matricula(): BelongsTo
    {
        return $this->belongsTo(Matricula::class, 'matricula_id');
    }

    public function cuotas(): HasMany
    {
        return $this->hasMany(Cuota::class, 'plan_pago_id')->orderBy('numero');
    }

    public function pagos(): HasMany
    {
        return $this->hasMany(Pago::class, 'plan_pago_id');
    }

    public function estaVigente(): bool
    {
        return $this->estado === EstadoPlanPago::Vigente;
    }

    /** La siguiente cuota sin pagar (las cuotas se pagan en orden). */
    public function siguienteCuotaPorPagar(): ?Cuota
    {
        return $this->cuotas()->where('estado', '!=', EstadoCuota::Pagada->value)->first();
    }
}
