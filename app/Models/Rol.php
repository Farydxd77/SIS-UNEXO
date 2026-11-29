<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['nombre', 'descripcion'])]
class Rol extends Model
{
    /** Sin esto Laravel buscaria la tabla 'rols'. */
    protected $table = 'roles';

    /** Rol 1 ---- 0..* User. */
    public function usuarios(): HasMany
    {
        return $this->hasMany(User::class);
    }

    /** Matriz de acceso: permisos concedidos a este rol. */
    public function permisos(): BelongsToMany
    {
        return $this->belongsToMany(Permiso::class, 'rol_permiso', 'rol_id', 'permiso_id');
    }

    public function etiqueta(): string
    {
        return ucfirst($this->nombre);
    }
}
