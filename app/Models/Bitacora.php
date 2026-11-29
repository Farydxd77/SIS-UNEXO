<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Http\Request;

/**
 * Registro de auditoria. Solo se inserta: nunca se edita ni se borra.
 */
#[Fillable(['user_id', 'evento', 'email', 'ip', 'user_agent', 'metodo', 'recurso', 'codigo_estado'])]
class Bitacora extends Model
{
    public const EVENTO_LOGIN_EXITOSO = 'login_exitoso';

    public const EVENTO_LOGIN_FALLIDO = 'login_fallido';

    public const EVENTO_LOGOUT = 'logout';

    public const EVENTO_ACCESO = 'acceso';

    public const EVENTO_ACCESO_DENEGADO = 'acceso_denegado';

    protected $table = 'bitacora';

    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Registra un evento tomando IP, navegador y ruta de la peticion.
     *
     * @param  array{user_id?: ?int, email?: ?string, recurso?: ?string, codigo_estado?: ?int}  $datos
     */
    public static function registrar(string $evento, Request $request, array $datos = []): self
    {
        return self::create([
            'evento' => $evento,
            'ip' => $request->ip(),
            'user_agent' => mb_substr((string) $request->userAgent(), 0, 255),
            'metodo' => $request->method(),
            'recurso' => $datos['recurso'] ?? $request->route()?->getName() ?? $request->path(),
            'user_id' => $datos['user_id'] ?? null,
            'email' => $datos['email'] ?? null,
            'codigo_estado' => $datos['codigo_estado'] ?? null,
        ]);
    }
}
