import { createContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CLAVES, guardar, leer } from '@/lib/almacenamiento';

export type Tema = 'ninos' | 'jovenes' | 'adultos';
export type ModoPreferido = 'claro' | 'oscuro' | 'auto';
export type ModoEfectivo = 'claro' | 'oscuro';

export interface Preferencias {
    tema: Tema;
    modo: ModoPreferido;
    altoContraste: boolean;
    /** Porcentaje del tamaño base de la letra (80 a 150). */
    escalaFuente: number;
}

export interface ValorPreferencias extends Preferencias {
    modoEfectivo: ModoEfectivo;
    cambiar: (cambios: Partial<Preferencias>) => void;
    restablecer: () => void;
}

export const ESCALA_MINIMA = 80;
export const ESCALA_MAXIMA = 150;

const POR_DEFECTO: Preferencias = {
    tema: 'adultos',
    modo: 'claro',
    altoContraste: false,
    escalaFuente: 100,
};

/** Modo automatico por horario: dia de 07:00 a 18:59, noche el resto. */
function modoSegunHora(fecha = new Date()): ModoEfectivo {
    const hora = fecha.getHours();
    return hora >= 7 && hora < 19 ? 'claro' : 'oscuro';
}

export const PreferenciasContext = createContext<ValorPreferencias | null>(null);

export function PreferenciasProvider({ children }: { children: ReactNode }) {
    const [preferencias, setPreferencias] = useState<Preferencias>(() => ({
        ...POR_DEFECTO,
        ...leer<Partial<Preferencias>>(CLAVES.preferencias, {}),
    }));
    const [modoHorario, setModoHorario] = useState<ModoEfectivo>(modoSegunHora);

    // En modo automatico se revisa la hora cada minuto para conmutar solo.
    useEffect(() => {
        const intervalo = window.setInterval(() => setModoHorario(modoSegunHora()), 60_000);
        return () => window.clearInterval(intervalo);
    }, []);

    const modoEfectivo: ModoEfectivo = preferencias.modo === 'auto' ? modoHorario : preferencias.modo;

    useEffect(() => {
        const raiz = document.documentElement;
        raiz.dataset.tema = preferencias.tema;
        raiz.dataset.modo = modoEfectivo;
        raiz.dataset.bsTheme = modoEfectivo === 'oscuro' ? 'dark' : 'light';
        raiz.dataset.contraste = preferencias.altoContraste ? 'alto' : 'normal';
        raiz.style.fontSize = `${preferencias.escalaFuente}%`;
        guardar(CLAVES.preferencias, preferencias);
    }, [preferencias, modoEfectivo]);

    const valor = useMemo<ValorPreferencias>(
        () => ({
            ...preferencias,
            modoEfectivo,
            cambiar: (cambios) =>
                setPreferencias((actual) => {
                    const siguiente = { ...actual, ...cambios };
                    siguiente.escalaFuente = Math.min(ESCALA_MAXIMA, Math.max(ESCALA_MINIMA, siguiente.escalaFuente));
                    return siguiente;
                }),
            restablecer: () => setPreferencias(POR_DEFECTO),
        }),
        [preferencias, modoEfectivo],
    );

    return <PreferenciasContext.Provider value={valor}>{children}</PreferenciasContext.Provider>;
}
