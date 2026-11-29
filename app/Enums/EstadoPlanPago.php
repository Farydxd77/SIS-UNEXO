<?php

namespace App\Enums;

/**
 * Estado de un plan de pagos:  vigente -> completado | cancelado
 */
enum EstadoPlanPago: string
{
    case Vigente = 'vigente';
    case Completado = 'completado';
    case Cancelado = 'cancelado';

    public function etiqueta(): string
    {
        return match ($this) {
            self::Vigente => 'Vigente',
            self::Completado => 'Completado',
            self::Cancelado => 'Cancelado',
        };
    }
}
