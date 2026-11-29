<?php

namespace App\Enums;

/**
 * Resultado de una transaccion en la pasarela.
 */
enum EstadoPago: string
{
    case Aprobado = 'aprobado';
    case Rechazado = 'rechazado';

    public function etiqueta(): string
    {
        return match ($this) {
            self::Aprobado => 'Aprobado',
            self::Rechazado => 'Rechazado',
        };
    }
}
