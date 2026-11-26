<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as ReglaPassword;
use Illuminate\View\View;

/**
 * "¿Olvidaste tu contrasena?": el usuario pide un enlace por correo y con
 * el crea una contrasena nueva, sin pasar por el administrador.
 */
class PasswordOlvidadoController extends Controller
{
    /** GET /password/olvidada - Formulario para pedir el enlace. */
    public function create(): View
    {
        return view('auth.password-olvidada');
    }

    /** POST /password/olvidada - Envia el enlace al correo. */
    public function enviarEnlace(Request $request): RedirectResponse
    {
        $request->validate(
            ['email' => ['required', 'email']],
            [
                'email.required' => 'El correo es obligatorio.',
                'email.email' => 'El correo no tiene un formato válido.',
            ],
        );

        // Las cuentas desactivadas no reciben enlace: 'activo' se vuelve un WHERE.
        $estado = Password::sendResetLink([
            'email' => $request->input('email'),
            'activo' => true,
        ]);

        if ($estado === Password::RESET_THROTTLED) {
            return back()->withInput()
                ->withErrors(['email' => 'Ya te enviamos un enlace hace poco. Espera un minuto antes de pedir otro.']);
        }

        // Mensaje generico a proposito: no revelamos si el correo existe.
        return back()->with(
            'exito',
            'Si el correo está registrado, te llegará un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.'
        );
    }

    /** GET /password/restablecer/{token} - Formulario de la contrasena nueva. */
    public function edit(Request $request, string $token): View
    {
        return view('auth.password-restablecer', [
            'token' => $token,
            'email' => $request->query('email'),
        ]);
    }

    /** POST /password/restablecer - Guarda la contrasena nueva. */
    public function update(Request $request): RedirectResponse
    {
        $request->validate([
            'token' => ['required'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', ReglaPassword::min(8)],
        ], [
            'email.required' => 'El correo es obligatorio.',
            'password.required' => 'La nueva contraseña es obligatoria.',
            'password.confirmed' => 'Las contraseñas no coinciden.',
            'password.min' => 'La contraseña debe tener al menos 8 caracteres.',
        ]);

        $estado = Password::reset(
            [...$request->only('email', 'password', 'password_confirmation', 'token'), 'activo' => true],
            function (User $usuario, string $password) {
                $usuario->forceFill([
                    'password' => $password,
                    'remember_token' => Str::random(60),
                    // La eligio el mismo usuario: ya no hace falta el cambio obligatorio.
                    'debe_cambiar_password' => false,
                ])->save();

                event(new PasswordReset($usuario));
            }
        );

        if ($estado !== Password::PASSWORD_RESET) {
            return back()->withInput($request->only('email'))
                ->withErrors(['email' => 'El enlace no es válido o ya venció. Pide uno nuevo.']);
        }

        return redirect()->route('login')
            ->with('exito', 'Contraseña actualizada. Ya puedes iniciar sesión.');
    }
}
