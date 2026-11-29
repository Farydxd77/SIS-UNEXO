<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Correo con el enlace para crear una contrasena nueva ("¿Olvidaste tu
 * contrasena?"). Reemplaza al aviso en ingles que trae Laravel.
 */
class RestablecerPasswordNotification extends Notification
{
    use Queueable;

    public function __construct(public string $token) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        // Abre la pantalla de React: /password/restablecer/{token}?email=...
        $url = route('spa', ['ruta' => 'password/restablecer/'.$this->token])
            .'?'.http_build_query(['email' => $notifiable->getEmailForPasswordReset()]);

        $minutos = config('auth.passwords.'.config('auth.defaults.passwords').'.expire');

        return (new MailMessage)
            ->subject('Restablecer tu contraseña de UNEXO')
            ->greeting("Hola, {$notifiable->name}")
            ->line('Recibimos un pedido para restablecer la contraseña de tu cuenta.')
            ->action('Crear una contraseña nueva', $url)
            ->line("El enlace vence en {$minutos} minutos.")
            ->line('Si no lo pediste tú, ignora este correo: tu contraseña sigue igual.')
            ->salutation('Saludos, '.config('mail.from.name'));
    }
}
