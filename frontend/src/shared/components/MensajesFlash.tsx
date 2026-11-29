import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Alerta } from '@/components';

export interface EstadoFlash {
    exito?: string;
    error?: string;
    aviso?: string;
}

/**
 * Mensajes de una sola vez, como layouts/mensajes.blade.php (session('exito')...).
 * Para mostrarlos, navegar con estado:
 *
 *   navegar('/usuarios', { state: { exito: 'Usuario creado.' } });
 */
export function MensajesFlash() {
    const ubicacion = useLocation();
    const [mensajes, setMensajes] = useState<EstadoFlash>({});

    useEffect(() => {
        const estado = (ubicacion.state ?? {}) as EstadoFlash;
        setMensajes({ exito: estado.exito, error: estado.error, aviso: estado.aviso });
    }, [ubicacion.key, ubicacion.state]);

    return (
        <>
            {mensajes.exito && (
                <Alerta key={`e-${ubicacion.key}`} tipo="exito" cerrable>
                    {mensajes.exito}
                </Alerta>
            )}
            {mensajes.error && (
                <Alerta key={`x-${ubicacion.key}`} tipo="peligro" cerrable>
                    {mensajes.error}
                </Alerta>
            )}
            {mensajes.aviso && (
                <Alerta key={`a-${ubicacion.key}`} tipo="aviso">
                    {mensajes.aviso}
                </Alerta>
            )}
        </>
    );
}
