import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import type { ReactNode } from 'react';
import { clienteConsultas, opcionesPersistencia } from '@/shared/consultas/clienteConsultas';

/**
 * Contexto de datos del servidor. Aqui vive la cache de TanStack Query
 * (un QueryClientProvider por dentro) y se restaura desde sessionStorage al
 * recargar la pagina. Cualquier componente la usa con useConsulta().
 */
export function ConsultasProvider({ children }: { children: ReactNode }) {
    return (
        <PersistQueryClientProvider client={clienteConsultas} persistOptions={opcionesPersistencia}>
            {children}
        </PersistQueryClientProvider>
    );
}
