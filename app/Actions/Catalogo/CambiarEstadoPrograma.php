<?php

namespace App\Actions\Catalogo;

use App\Enums\EstadoComercial;
use App\Models\Modulo;
use App\Models\Programa;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Maquina de estados comerciales del programa: borrador -> abierto <-> cerrado.
 * Al abrirlo se abren tambien sus modulos en borrador (sin eso no se podria
 * crear la cohorte, RN 3.2).
 */
class CambiarEstadoPrograma
{
    /**
     * @return int Cantidad de modulos que se abrieron junto con el programa.
     *
     * @throws ValidationException
     */
    public function ejecutar(Programa $programa, EstadoComercial $destino): int
    {
        if (! $programa->estado_comercial->puedePasarA($destino)) {
            $this->rechazar("No se puede pasar de {$programa->estado_comercial->etiqueta()} a {$destino->etiqueta()}.");
        }

        $enBorrador = collect();

        if ($destino === EstadoComercial::Abierto) {
            // RN 2.4: datos completos.
            if (! $programa->datosCompletos()) {
                $this->rechazar('Para abrir el programa falta: '.implode(', ', $programa->datosFaltantes()).'.');
            }

            // RN 2.5: no puede abrirse con menos modulos que cantidad_modulos.
            if (! $programa->estructuraCompleta()) {
                $this->rechazar('No se puede abrir el programa: tiene '.$programa->indicadorEstructura().'. Completa la estructura primero.');
            }

            $enBorrador = $programa->modulos()->where('estado_comercial', EstadoComercial::Borrador)->get();
            $incompletos = $enBorrador->reject(fn (Modulo $modulo) => $modulo->datosCompletos());

            if ($incompletos->isNotEmpty()) {
                $this->rechazar('No se puede abrir el programa: a estos módulos les faltan datos (horas o precio): '.$incompletos->pluck('nombre')->join(', ').'.');
            }
        }

        // RN 2.6
        if ($destino === EstadoComercial::Borrador && $programa->tieneActividad()) {
            $this->rechazar('No se puede volver a borrador: el programa ya tiene cohortes abiertas.');
        }

        DB::transaction(function () use ($programa, $destino, $enBorrador) {
            $programa->update(['estado_comercial' => $destino]);

            if ($enBorrador->isNotEmpty()) {
                Modulo::whereIn('id', $enBorrador->modelKeys())->update(['estado_comercial' => EstadoComercial::Abierto]);
            }
        });

        return $enBorrador->count();
    }

    /**
     * @throws ValidationException
     */
    private function rechazar(string $mensaje): never
    {
        throw ValidationException::withMessages(['estado_comercial' => $mensaje]);
    }
}
