import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { QueryClient } from '@tanstack/react-query';

/** Clave con la que se guarda la cache en sessionStorage. */
const CLAVE_CACHE = 'unexo.consultas.v1';

/** Cuanto tiempo un dato se considera "fresco": mientras lo sea, no se vuelve a pedir a la API. */
const FRESCO_POR = 2 * 60 * 1000;

/** Cuanto se guarda una consulta que nadie esta usando (y lo que se conserva tras un F5). */
const GUARDAR_POR = 24 * 60 * 60 * 1000;

/**
 * Cache unica de datos del servidor (TanStack Query).
 *
 * - Lo que ya se cargo se muestra al instante al volver a una pantalla o tras un F5.
 * - Si el dato tiene mas de 2 minutos, se refresca por detras sin bloquear la pantalla.
 * - Cualquier POST/PUT/PATCH/DELETE exitoso invalida la cache (ver api/cliente.ts),
 *   asi lo que se crea o edita aparece en las listas sin recargar.
 */
export const clienteConsultas = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: FRESCO_POR,
            gcTime: GUARDAR_POR,
            retry: 1,
            refetchOnWindowFocus: true,
        },
    },
});

/** Persiste la cache en sessionStorage: sobrevive al F5 y se borra al cerrar la pestaña. */
export const persistidorConsultas = createSyncStoragePersister({
    storage: typeof window === 'undefined' ? undefined : window.sessionStorage,
    key: CLAVE_CACHE,
});

export const opcionesPersistencia = {
    persister: persistidorConsultas,
    maxAge: GUARDAR_POR,
};

/** Borra todo lo guardado (al cerrar sesion o cuando cambia el usuario). */
export function limpiarConsultas(): void {
    clienteConsultas.clear();
    try {
        window.sessionStorage.removeItem(CLAVE_CACHE);
    } catch {
        // Sin acceso al almacenamiento: con limpiar la memoria basta.
    }
}

/** Marca todo como viejo: las pantallas abiertas se refrescan por detras y las demas al volver. */
export function invalidarConsultas(): void {
    void clienteConsultas.invalidateQueries();
}
