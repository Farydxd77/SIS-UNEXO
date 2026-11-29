<?php

namespace App\Actions\Catalogo;

use App\Enums\EstadoComercial;
use App\Models\Modulo;
use Illuminate\Validation\ValidationException;

/**
 * Maquina de estados comerciales del modulo: borrador -> abierto <-> cerrado.
 */
class CambiarEstadoModulo
{
    /**
     * @throws ValidationException
     */
    public function ejecutar(Modulo $modulo, EstadoComercial $destino): void
    {
        if (! $modulo->estado_comercial->puedePasarA($destino)) {
            $this->rechazar("No se puede pasar de {$modulo->estado_comercial->etiqueta()} a {$destino->etiqueta()}.");
        }

        // RN 2.4: para abrir, el registro debe estar completo.
        if ($destino === EstadoComercial::Abierto && ! $modulo->datosCompletos()) {
            $this->rechazar('Para abrir el módulo falta: '.implode(', ', $modulo->datosFaltantes()).'.');
        }

        // RN 2.6: solo se vuelve a borrador si nunca tuvo grupos ni programas.
        if ($destino === EstadoComercial::Borrador && $modulo->tieneActividad()) {
            $this->rechazar('No se puede volver a borrador: el módulo ya está en programas o tiene grupos abiertos.');
        }

        $modulo->update(['estado_comercial' => $destino]);
    }

    /**
     * @throws ValidationException
     */
    private function rechazar(string $mensaje): never
    {
        throw ValidationException::withMessages(['estado_comercial' => $mensaje]);
    }
}
