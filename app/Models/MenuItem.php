<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Opcion del menu dinamico. Cada una exige un permiso: el menu de un
 * usuario son las opciones cuyos permisos tiene alguno de sus roles.
 */
#[Fillable(['texto', 'ruta', 'icono', 'seccion', 'orden', 'permiso_id', 'activo'])]
class MenuItem extends Model
{
    protected function casts(): array
    {
        return ['activo' => 'boolean'];
    }

    public function permiso(): BelongsTo
    {
        return $this->belongsTo(Permiso::class);
    }

    /**
     * @param  array<int, string>  $clavesPermiso
     */
    public function scopeVisiblesCon(Builder $query, array $clavesPermiso): void
    {
        $query->where('activo', true)
            ->whereHas('permiso', fn (Builder $q) => $q->whereIn('clave', $clavesPermiso))
            ->orderBy('seccion')
            ->orderBy('orden');
    }
}
