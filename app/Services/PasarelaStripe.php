<?php

namespace App\Services;

use App\Exceptions\ReglaDeNegocioException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

/**
 * Pasarela de pago Stripe (Checkout), usada en MODO DE PRUEBA.
 *
 * Se habla con la API REST de Stripe con el cliente HTTP de Laravel:
 *   1. crearCheckout(): crea una sesion de pago y devuelve la URL de Stripe
 *      a la que se redirige al estudiante.
 *   2. obtenerSesion(): al volver, se consulta la sesion para confirmar que
 *      Stripe cobro (payment_status = paid) antes de matricular.
 *
 * Tarjeta de prueba: 4242 4242 4242 4242, cualquier fecha futura y CVC.
 */
class PasarelaStripe
{
    private const API = 'https://api.stripe.com/v1';

    public function configurada(): bool
    {
        return filled(config('services.stripe.secret'));
    }

    /**
     * @return array{id: string, url: string}
     */
    public function crearCheckout(string $concepto, float $monto, string $email, string $urlExito, string $urlCancelar, array $metadatos = []): array
    {
        $parametros = [
            'mode' => 'payment',
            'customer_email' => $email,
            'success_url' => $urlExito,
            'cancel_url' => $urlCancelar,
            'line_items[0][quantity]' => 1,
            'line_items[0][price_data][currency]' => config('services.stripe.moneda'),
            // Stripe trabaja en centavos.
            'line_items[0][price_data][unit_amount]' => (int) round($monto * 100),
            'line_items[0][price_data][product_data][name]' => $concepto,
        ];

        foreach ($metadatos as $clave => $valor) {
            $parametros["metadata[{$clave}]"] = (string) $valor;
        }

        $sesion = $this->llamar(fn (PendingRequest $http) => $http->asForm()->post(self::API.'/checkout/sessions', $parametros));

        return ['id' => $sesion['id'], 'url' => $sesion['url']];
    }

    /**
     * @return array<string, mixed>
     */
    public function obtenerSesion(string $id): array
    {
        return $this->llamar(fn (PendingRequest $http) => $http->get(self::API.'/checkout/sessions/'.urlencode($id)));
    }

    /**
     * @param  callable(PendingRequest): Response  $peticion
     * @return array<string, mixed>
     */
    private function llamar(callable $peticion): array
    {
        try {
            return $peticion(Http::withToken((string) config('services.stripe.secret'))->timeout(20))
                ->throw()
                ->json();
        } catch (RequestException|ConnectionException $e) {
            // Stripe respondio con error o no se pudo conectar (red, certificados...).
            report($e);

            throw new ReglaDeNegocioException('La pasarela de pago no respondió correctamente. Inténtalo de nuevo en unos minutos.');
        }
    }
}
