<?php

namespace App\Models;

use App\Enums\TipoMetodoPago;
use Database\Factories\MetodoPagoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Metodo de pago de un usuario. De las tarjetas solo se guarda la marca,
 * los ultimos 4 digitos, el titular y el vencimiento (nunca numero ni CVV).
 */
#[Fillable([
    'user_id', 'tipo', 'alias', 'marca', 'ultimos_digitos', 'titular',
    'mes_vencimiento', 'anio_vencimiento', 'predeterminado', 'activo',
])]
class MetodoPago extends Model
{
    /** @use HasFactory<MetodoPagoFactory> */
    use HasFactory;

    protected $table = 'metodos_pago';

    protected function casts(): array
    {
        return [
            'tipo' => TipoMetodoPago::class,
            'mes_vencimiento' => 'integer',
            'anio_vencimiento' => 'integer',
            'predeterminado' => 'boolean',
            'activo' => 'boolean',
        ];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function pagos(): HasMany
    {
        return $this->hasMany(Pago::class, 'metodo_pago_id');
    }

    public function esTarjeta(): bool
    {
        return $this->tipo === TipoMetodoPago::Tarjeta;
    }

    /** "Visa •••• 1111" para tarjetas, o el tipo y el alias para QR y transferencia. */
    public function descripcion(): string
    {
        if ($this->esTarjeta()) {
            return ucfirst((string) $this->marca).' •••• '.$this->ultimos_digitos;
        }

        return $this->tipo->etiqueta().' ('.$this->alias.')';
    }

    public function scopeActivos(Builder $query): void
    {
        $query->where('activo', true);
    }
}
