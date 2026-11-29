<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\RestablecerPasswordApiRequest;
use App\Http\Requests\Api\SolicitarEnlacePasswordRequest;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * "¿Olvidaste tu contrasena?" para el frontend React (rutas PUBLICAS).
 * Misma logica que Auth\PasswordOlvidadoController, respondiendo JSON.
 */
class PasswordOlvidadoApiController extends Controller
{
    /**
     * POST /api/v1/auth/password/olvidada - Envia el enlace al correo.
     */
    public function solicitar(SolicitarEnlacePasswordRequest $request): JsonResponse
    {
        // Las cuentas desactivadas no reciben enlace: 'activo' se vuelve un WHERE.
        $estado = Password::sendResetLink([
            'email' => $request->validated('email'),
            'activo' => true,
        ]);

        if ($estado === Password::RESET_THROTTLED) {
            throw ValidationException::withMessages([
                'email' => 'Ya te enviamos un enlace hace poco. Espera un minuto antes de pedir otro.',
            ]);
        }

        // Mensaje generico a proposito: no revelamos si el correo existe.
        return response()->json([
            'message' => 'Si el correo está registrado, te llegará un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.',
        ]);
    }

    /**
     * POST /api/v1/auth/password/restablecer - Guarda la contrasena nueva.
     */
    public function restablecer(RestablecerPasswordApiRequest $request): JsonResponse
    {
        $estado = Password::reset(
            [...$request->safe()->only('email', 'password', 'token'), 'activo' => true],
            function (User $usuario, string $password) {
                $usuario->forceFill([
                    'password' => $password,
                    'remember_token' => Str::random(60),
                    // La eligio el mismo usuario: ya no hace falta el cambio obligatorio.
                    'debe_cambiar_password' => false,
                ])->save();

                // Quien tenia la contrasena anterior pierde sus sesiones abiertas.
                $usuario->tokens()->delete();

                event(new PasswordReset($usuario));
            }
        );

        if ($estado !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => 'El enlace no es válido o ya venció. Pide uno nuevo.',
            ]);
        }

        return response()->json(['message' => 'Contraseña actualizada. Ya puedes iniciar sesión.']);
    }
}
