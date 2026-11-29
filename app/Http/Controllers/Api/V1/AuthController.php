<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\LoginApiRequest;
use App\Http\Resources\UsuarioSesionResource;
use App\Models\Bitacora;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/**
 * Autenticacion del frontend React (capa de presentacion) contra la API.
 * Entrega un token Sanctum que el cliente envia como "Bearer" en cada peticion.
 * Cada intento, exitoso o fallido, queda en la bitacora con su IP.
 */
class AuthController extends Controller
{
    /**
     * POST /api/v1/auth/login
     */
    public function login(LoginApiRequest $request): JsonResponse
    {
        $email = $request->validated('email');
        $usuario = User::where('email', $email)->first();

        // Mensaje generico a proposito: no revelamos si fallo el correo,
        // la contraseña o si la cuenta esta desactivada.
        if (! $usuario || ! $usuario->activo || ! Hash::check($request->validated('password'), $usuario->password)) {
            Bitacora::registrar(Bitacora::EVENTO_LOGIN_FALLIDO, $request, [
                'user_id' => $usuario?->id,
                'email' => $email,
                'codigo_estado' => 422,
            ]);

            throw ValidationException::withMessages([
                'email' => 'Las credenciales no son correctas o la cuenta está desactivada.',
            ]);
        }

        $token = $usuario->createToken($request->validated('dispositivo') ?? 'spa')->plainTextToken;

        Bitacora::registrar(Bitacora::EVENTO_LOGIN_EXITOSO, $request, [
            'user_id' => $usuario->id,
            'email' => $email,
            'codigo_estado' => 200,
        ]);

        return response()->json([
            'token' => $token,
            'usuario' => new UsuarioSesionResource($usuario->load('roles')),
        ]);
    }

    /**
     * GET /api/v1/auth/yo
     */
    public function yo(Request $request): UsuarioSesionResource
    {
        return new UsuarioSesionResource($request->user()->load('roles'));
    }

    /**
     * POST /api/v1/auth/logout - Revoca solo el token con el que se hizo la peticion.
     */
    public function logout(Request $request): JsonResponse
    {
        $usuario = $request->user();
        $usuario->currentAccessToken()->delete();

        Bitacora::registrar(Bitacora::EVENTO_LOGOUT, $request, ['user_id' => $usuario->id, 'codigo_estado' => 200]);

        return response()->json(['message' => 'Sesión cerrada.']);
    }
}
