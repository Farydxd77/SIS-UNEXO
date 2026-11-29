import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { EstadoComercial, RespuestaGuardado } from './tipos';
import { mensajeDeFallo } from './utilidades';

/**
 * PATCH .../estado y vuelve a la misma pantalla con el mensaje, como el
 * back()->with('exito'|'error', ...) del original.
 */
export function useCambioEstado<T>(cambiar: (destino: EstadoComercial) => Promise<RespuestaGuardado<T>>, alActualizar: (nuevo: T) => void) {
    const navegar = useNavigate();
    const ubicacion = useLocation();
    const [enviando, setEnviando] = useState(false);

    const cambiarEstado = async (destino: EstadoComercial) => {
        setEnviando(true);
        try {
            const respuesta = await cambiar(destino);
            alActualizar(respuesta.data);
            navegar(ubicacion.pathname + ubicacion.search, { replace: true, state: { exito: respuesta.message } });
        } catch (error) {
            navegar(ubicacion.pathname + ubicacion.search, { replace: true, state: { error: mensajeDeFallo(error) } });
        } finally {
            setEnviando(false);
        }
    };

    return { enviando, cambiarEstado };
}
