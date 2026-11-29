import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '@/api/cliente';

/**
 * Registra la visita de la pagina actual y devuelve su total acumulado.
 * Consume POST /api/v1/visitas (contador persistente en PostgreSQL).
 * Mientras ese endpoint no exista devuelve null y el footer no muestra cifra.
 */
export function useVisitasPagina(): number | null {
    const { pathname } = useLocation();
    const [total, setTotal] = useState<number | null>(null);

    useEffect(() => {
        let vigente = true;

        api.post<{ total: number }>('/visitas', { ruta: pathname })
            .then(({ data }) => vigente && setTotal(data.total))
            .catch(() => vigente && setTotal(null));

        return () => {
            vigente = false;
        };
    }, [pathname]);

    return total;
}
