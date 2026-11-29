<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\ActualizarPasswordCuentaRequest;
use App\Http\Requests\Api\ActualizarTelefonoCuentaRequest;
use App\Http\Resources\CuentaResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * "Mi cuenta" (todos los roles). El usuario edita SOLO su telefono y su
 * contrasena: nombre, documento y correo son datos oficiales del admin.
 */
class CuentaController extends Controller
{
    /**
     * GET /api/v1/cuenta
     */
    public function show(Request $request): CuentaResource
    {
        return new CuentaResource($request->user()->load('roles'));
    }

    /**
     * PUT /api/v1/cuenta - Solo el telefono; los demas campos ni se leen.
     */
    public function update(ActualizarTelefonoCuentaRequest $request): JsonResponse
    {
        $usuario = $request->user();
        $usuario->update(['telefono' => trim($request->validated('telefono'))]);

        return (new CuentaResource($usuario->load('roles')))
            ->additional(['message' => 'Teléfono actualizado.'])
            ->response();
    }

    /**
     * PUT /api/v1/cuenta/password - Cumple tambien el cambio obligatorio (RN 1.7).
     */
    public function actualizarPassword(ActualizarPasswordCuentaRequest $request): JsonResponse
    {
        $usuario = $request->user();

        $usuario->update([
            'password' => $request->validated('password'),
            'debe_cambiar_password' => false,
        ]);

        // Cierra las demas sesiones abiertas con la contrasena anterior.
        $tokenActual = $usuario->currentAccessToken();
        $usuario->tokens()
            ->when($tokenActual instanceof PersonalAccessToken, fn ($q) => $q->whereKeyNot($tokenActual->getKey()))
            ->delete();

        return response()->json(['message' => 'Contraseña actualizada correctamente.']);
    }
}
