import { useEffect, useState } from 'react';
import { catalogoApi } from '@/api/catalogo';
import type { Catalogo } from '@/api/tipos';
import { mensajeDeError } from '@/lib/errores';

export function useCatalogo() {
    const [catalogo, setCatalogo] = useState<Catalogo | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        let vigente = true;

        catalogoApi
            .obtener()
            .then((datos) => vigente && setCatalogo(datos))
            .catch((e) => vigente && setError(mensajeDeError(e)))
            .finally(() => vigente && setCargando(false));

        return () => {
            vigente = false;
        };
    }, []);

    return { catalogo, error, cargando };
}
