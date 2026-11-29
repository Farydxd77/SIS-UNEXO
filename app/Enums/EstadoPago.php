<?php

namespace App\Enums;

/**
 * Resultado de una transaccion en la pasarela.
 */
enum EstadoPago: string
{
    case Aprobado = 'aprobado';
    case Rechazado = 'rechazado';
    // Inscripcion en linea: esperando que la pasarela externa confirme el cobro.
    case Pendiente = 'pendiente';

    public function etiqueta(): string
    {
        return match ($this) {
            self::Aprobado => 'Aprobado',
            self::Rechazado => 'Rechazado',
            self::Pendiente => 'Pendiente',
        };
    }
}
