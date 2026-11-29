<?php

namespace App\Models;

use App\Enums\EstadoPago;
use Database\Factories\PagoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Transaccion procesada por la pasarela (aprobada o rechazada).
 */
#[Fillable([
    'user_id', 'metodo_pago_id', 'plan_pago_id', 'cuota_id', 'matricula_id',
    'concepto', 'monto', 'moneda', 'estado', 'codigo_transaccion', 'mensaje_pasarela',
    'pasarela', 'referencia_externa', 'inscripcion',
])]
class Pago extends Model
{
    /** @use HasFactory<PagoFactory> */
    use HasFactory;

    public const MONEDA = 'BOB';

    protected $table = 'pagos';

    protected function casts(): array
    {
        return [
            'monto' => 'decimal:2',
            'estado' => EstadoPago::class,
            'inscripcion' => 'array',
        ];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function metodoPago(): BelongsTo
    {
        return $this->belongsTo(MetodoPago::class, 'metodo_pago_id');
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(PlanPago::class, 'plan_pago_id');
    }

    public function cuota(): BelongsTo
    {
        return $this->belongsTo(Cuota::class, 'cuota_id');
    }

    public function matricula(): BelongsTo
    {
        return $this->belongsTo(Matricula::class, 'matricula_id');
    }

    public function scopeAprobados(Builder $query): void
    {
        $query->where('estado', EstadoPago::Aprobado->value);
    }
}
