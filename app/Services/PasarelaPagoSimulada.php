<?php

namespace App\Services;

use App\Models\MetodoPago;
use App\Models\Pago;
use Illuminate\Support\Str;

/**
 * Pasarela de pagos SIMULADA (no hay cobro real ni se contacta a ningun banco).
 *
 * Al registrar una tarjeta valida el numero con el algoritmo de Luhn, detecta la
 * marca por el BIN y exige un vencimiento futuro. Al cobrar aprueba siempre,
 * salvo estas reglas de prueba:
 *
 *   - Tarjeta terminada en 0002            -> rechazado: "Fondos insuficientes."
 *   - Tarjeta terminada en 0069            -> rechazado: "Transacción rechazada por el banco emisor."
 *   - Tarjeta vencida al momento del cobro -> rechazado: "La tarjeta está vencida."
 *   - Monto mayor a LIMITE_POR_TRANSACCION -> rechazado (cualquier metodo).
 *
 * Tarjetas de prueba: 4111 1111 1111 1111 (Visa), 5555 5555 5555 4444 (Mastercard),
 * 3782 822463 10005 (Amex) y 4000 0000 0000 0002 (Visa con fondos insuficientes).
 * QR Simple y transferencia se aprueban siempre (dentro del limite).
 */
class PasarelaPagoSimulada
{
    public const LIMITE_POR_TRANSACCION = 20000;

    public const MARCA_VISA = 'visa';

    public const MARCA_MASTERCARD = 'mastercard';

    public const MARCA_AMEX = 'amex';

    /** Deja solo los digitos ("4111 1111-1111 1111" -> "4111111111111111"). */
    public static function normalizarNumero(string $numero): string
    {
        return preg_replace('/\D/', '', $numero) ?? '';
    }

    /** Marca segun el BIN (primeros digitos), o null si no es Visa, Mastercard ni Amex. */
    public function marcaDeTarjeta(string $numero): ?string
    {
        $numero = self::normalizarNumero($numero);
        $largo = strlen($numero);

        if (preg_match('/^4/', $numero) && in_array($largo, [13, 16, 19], true)) {
            return self::MARCA_VISA;
        }

        if (preg_match('/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/', $numero) && $largo === 16) {
            return self::MARCA_MASTERCARD;
        }

        if (preg_match('/^3[47]/', $numero) && $largo === 15) {
            return self::MARCA_AMEX;
        }

        return null;
    }

    /** Algoritmo de Luhn (digito verificador de las tarjetas). */
    public function numeroValido(string $numero): bool
    {
        $numero = self::normalizarNumero($numero);

        if (strlen($numero) < 12 || strlen($numero) > 19) {
            return false;
        }

        $suma = 0;
        $duplicar = false;

        for ($i = strlen($numero) - 1; $i >= 0; $i--) {
            $digito = (int) $numero[$i];

            if ($duplicar) {
                $digito *= 2;
                if ($digito > 9) {
                    $digito -= 9;
                }
            }

            $suma += $digito;
            $duplicar = ! $duplicar;
        }

        return $suma % 10 === 0;
    }

    /** La tarjeta vale hasta el ultimo dia de su mes de vencimiento. */
    public function vencimientoVigente(int $mes, int $anio): bool
    {
        if ($mes < 1 || $mes > 12) {
            return false;
        }

        return now()->startOfMonth()->lessThanOrEqualTo(now()->setDate($anio, $mes, 1)->startOfMonth());
    }

    /**
     * Simula el cobro. No toca la base: quien llama guarda la transaccion.
     *
     * @return array{aprobado: bool, mensaje: string, codigo_transaccion: string}
     */
    public function cobrar(MetodoPago $metodo, float $monto): array
    {
        $rechazo = $this->motivoDeRechazo($metodo, $monto);

        return [
            'aprobado' => $rechazo === null,
            'mensaje' => $rechazo ?? 'Pago aprobado.',
            'codigo_transaccion' => $this->generarCodigoTransaccion(),
        ];
    }

    public function generarCodigoTransaccion(): string
    {
        do {
            $codigo = 'TX-'.now()->format('Ymd').'-'.Str::upper(Str::random(10));
        } while (Pago::where('codigo_transaccion', $codigo)->exists());

        return $codigo;
    }

    private function motivoDeRechazo(MetodoPago $metodo, float $monto): ?string
    {
        if ($monto > self::LIMITE_POR_TRANSACCION) {
            return 'El monto supera el límite por transacción de Bs '.number_format(self::LIMITE_POR_TRANSACCION, 0, ',', '.').'.';
        }

        if (! $metodo->esTarjeta()) {
            return null;
        }

        if (! $this->vencimientoVigente((int) $metodo->mes_vencimiento, (int) $metodo->anio_vencimiento)) {
            return 'La tarjeta está vencida.';
        }

        return match ($metodo->ultimos_digitos) {
            '0002' => 'Fondos insuficientes.',
            '0069' => 'Transacción rechazada por el banco emisor.',
            default => null,
        };
    }
}
