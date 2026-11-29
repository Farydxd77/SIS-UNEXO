import { useContext } from 'react';
import { PreferenciasContext, type ValorPreferencias } from '@/shared/context/PreferenciasContext';

export function usePreferencias(): ValorPreferencias {
    const contexto = useContext(PreferenciasContext);

    if (!contexto) {
        throw new Error('usePreferencias debe usarse dentro de <PreferenciasProvider>.');
    }

    return contexto;
}
