import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { mensajeDeError } from '@/lib/errores';

/**
 * Carga datos de la API a traves de la cache de TanStack Query y expone
 * { datos, cargando, actualizando, error, recargar }.
 *
 *   const { datos, cargando } = useConsulta('usuarios', () => usuariosApi.listar(filtros), [filtros]);
 *
 * - `clave` + `dependencias` identifican la consulta en la cache: si ya se pidio
 *   antes (en esta pestaña, aunque se haya hecho F5) se muestra al instante.
 * - `cargando` solo es true cuando todavia no hay ningun dato que mostrar.
 * - `actualizando` es true mientras se refresca por detras.
 * - Al cambiar filtros o pagina se sigue mostrando lo anterior hasta que llega lo nuevo.
 */
export function useConsulta<T>(clave: string, cargar: () => Promise<T>, dependencias: unknown[] = []) {
    const consulta = useQuery({
        queryKey: [clave, ...dependencias],
        queryFn: cargar,
        placeholderData: keepPreviousData,
    });
    const { refetch } = consulta;

    const recargar = useCallback(() => {
        void refetch();
    }, [refetch]);

    return {
        datos: (consulta.data ?? null) as T | null,
        cargando: consulta.isPending,
        actualizando: consulta.isFetching,
        error: consulta.error ? mensajeDeError(consulta.error) : null,
        recargar,
    };
}
