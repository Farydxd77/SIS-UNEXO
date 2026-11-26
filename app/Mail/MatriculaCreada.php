<?php

namespace App\Mail;

use App\Models\Matricula;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Collection;

/**
 * Aviso al estudiante de que quedo matriculado (Modulo 4). Si la cuenta se
 * acaba de crear, incluye la contrasena temporal para su primer ingreso.
 */
class MatriculaCreada extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * @param  Collection<int, Matricula>  $matriculas
     */
    public function __construct(
        public User $usuario,
        public Collection $matriculas,
        public ?string $passwordTemporal = null,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Tu matrícula en UNEXO está confirmada',
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'mail.matricula-creada',
            with: [
                'grupos' => (new EloquentCollection($this->matriculas->map->grupo->all()))
                    ->loadMissing(['modulo', 'horarios', 'cohorte.programa']),
                'urlAcceso' => route('login'),
            ],
        );
    }
}
