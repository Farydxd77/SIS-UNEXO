import { useCallback, useEffect, useRef, useState } from 'react';
import { mensajeDeError } from '@/lib/errores';

/**
 * Carga datos de la API y expone { datos, cargando, error, recargar }.
 * Se vuelve a ejecutar cuando cambian las dependencias (filtros, pagina...).
 *
 *   const { datos, cargando, error, recargar } = useConsulta(() => usuariosApi.listar(filtros), [filtros]);
 */
export function useConsulta<T>(cargar: () => Promise<T>, dependencias: unknown[] = []) {
    const [datos, setDatos] = useState<T | null>(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const cargarRef = useRef(cargar);
    cargarRef.current = cargar;
    const [version, setVersion] = useState(0);

    useEffect(() => {
        let vigente = true;
        setCargando(true);
        setError(null);

        cargarRef
            .current()
            .then((resultado) => vigente && setDatos(resultado))
            .catch((e) => vigente && setError(mensajeDeError(e)))
            .finally(() => vigente && setCargando(false));

        return () => {
            vigente = false;
        };
    }, [...dependencias, version]);

    const recargar = useCallback(() => setVersion((v) => v + 1), []);

    return { datos, cargando, error, recargar };
}
