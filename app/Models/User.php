<?php

namespace App\Models;

use App\Notifications\RestablecerPasswordNotification;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable([
    'rol_id',
    'name',
    'apellidos',
    'documento',
    'email',
    'correo_institucional',
    'telefono',
    'password',
    'activo',
    'google_id',
    'moodle_user_id',
    'crm_id',
    'debe_cambiar_password',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public const ROL_ADMINISTRADOR = 'administrador';

    public const ROL_DOCENTE = 'docente';

    public const ROL_ESTUDIANTE = 'estudiante';

    /** @var array<int, string>|null Permisos ya consultados en esta peticion. */
    protected ?array $clavesPermisoCache = null;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            // Encripta la contrasena automaticamente al asignarla (RN 1.7).
            'password' => 'hashed',
            'activo' => 'boolean',
            'debe_cambiar_password' => 'boolean',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Relaciones
    |--------------------------------------------------------------------------
    */

    /** Rol 1 ---- 0..* User: cada usuario tiene un solo rol (users.rol_id). */
    public function rol(): BelongsTo
    {
        return $this->belongsTo(Rol::class);
    }

    /**
     * PRIMER camino hacia grupos: como DOCENTE (uno por grupo).
     */
    public function gruposComoDocente(): HasMany
    {
        return $this->hasMany(Grupo::class, 'docente_id');
    }

    /**
     * SEGUNDO camino hacia grupos: como ESTUDIANTE, via matriculas.
     */
    public function matriculas(): HasMany
    {
        return $this->hasMany(Matricula::class, 'user_id');
    }

    /** Los grupos en los que esta inscrito como alumno. */
    public function gruposComoEstudiante(): BelongsToMany
    {
        return $this->belongsToMany(Grupo::class, 'matriculas', 'user_id', 'grupo_id')
            ->withPivot(['estado', 'nota_final', 'resultado'])
            ->withTimestamps();
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers de rol
    |--------------------------------------------------------------------------
    */

    public function tieneRol(string $rol): bool
    {
        return $this->rol?->nombre === $rol;
    }

    public function tieneAlgunRol(array $roles): bool
    {
        foreach ($roles as $rol) {
            if ($this->tieneRol($rol)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Claves de permiso del rol del usuario (matriz RBAC).
     *
     * @return array<int, string>
     */
    public function clavesPermiso(): array
    {
        return $this->clavesPermisoCache ??= self::permisosDelRol($this->rol?->nombre);
    }

    /**
     * Matriz de acceso definida en config/acceso.php.
     *
     * @return array<int, string>
     */
    public static function permisosDelRol(?string $rol): array
    {
        $asignados = $rol === null ? [] : config("acceso.roles.{$rol}", []);
        $claves = $asignados === '*' ? array_keys(config('acceso.permisos')) : $asignados;
        sort($claves);

        return $claves;
    }

    public function tienePermiso(string $clave): bool
    {
        return in_array($clave, $this->clavesPermiso(), true);
    }

    public function esAdministrador(): bool
    {
        return $this->tieneRol(self::ROL_ADMINISTRADOR);
    }

    public function esDocente(): bool
    {
        return $this->tieneRol(self::ROL_DOCENTE);
    }

    public function esEstudiante(): bool
    {
        return $this->tieneRol(self::ROL_ESTUDIANTE);
    }

    /*
    |--------------------------------------------------------------------------
    | Accessors y scopes
    |--------------------------------------------------------------------------
    */

    /** "¿Olvidaste tu contrasena?": el correo con el enlace, en espanol. */
    public function sendPasswordResetNotification(#[\SensitiveParameter] $token): void
    {
        $this->notify(new RestablecerPasswordNotification($token));
    }

    public function getNombreCompletoAttribute(): string
    {
        return trim("{$this->name} {$this->apellidos}");
    }

    public function scopeActivos(Builder $query): void
    {
        $query->where('activo', true);
    }

    public function scopeConRol(Builder $query, string $rol): void
    {
        $query->whereHas('rol', fn (Builder $q) => $q->where('nombre', $rol));
    }

    /**
     * RN 1.5: no se puede quitar el rol al ultimo administrador activo.
     * Cuenta cuantos admins activos hay ademas de este usuario.
     */
    public static function otrosAdministradoresActivos(?int $exceptoId = null): int
    {
        return self::query()
            ->activos()
            ->conRol(self::ROL_ADMINISTRADOR)
            ->when($exceptoId, fn (Builder $q) => $q->whereKeyNot($exceptoId))
            ->count();
    }
}
