<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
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

    /**
     * Permisos de este rol segun config/acceso.php.
     *
     * @return array<int, string>
     */
    public function clavesPermiso(): array
    {
        return User::permisosDelRol($this->nombre);
    }

    public function etiqueta(): string
    {
        return ucfirst($this->nombre);
    }
}
