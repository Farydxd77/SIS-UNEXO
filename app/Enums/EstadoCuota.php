<?php

namespace App\Enums;

/**
 * Estado de una cuota. "Vencida" es una pendiente cuya fecha ya paso:
 * todavia se puede pagar.
 */
enum EstadoCuota: string
{
    case Pendiente = 'pendiente';
    case Pagada = 'pagada';
    case Vencida = 'vencida';

    public function etiqueta(): string
    {
        return match ($this) {
            self::Pendiente => 'Pendiente',
            self::Pagada => 'Pagada',
            self::Vencida => 'Vencida',
        };
    }
}
