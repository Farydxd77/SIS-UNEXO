<?php

namespace App\Enums;

/**
 * Tipos de metodo de pago que acepta la pasarela simulada.
 */
enum TipoMetodoPago: string
{
    case Tarjeta = 'tarjeta';
    case QrSimple = 'qr_simple';
    case Transferencia = 'transferencia';

    public function etiqueta(): string
    {
        return match ($this) {
            self::Tarjeta => 'Tarjeta',
            self::QrSimple => 'QR Simple',
            self::Transferencia => 'Transferencia bancaria',
        };
    }
}
