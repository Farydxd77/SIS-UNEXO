import type { ReactNode } from 'react';

type Tono = 'neutro' | 'primario' | 'exito' | 'peligro' | 'aviso';

const tonos: Record<Tono, string> = {
    neutro: 'border-borde text-texto-suave',
    primario: 'border-primario text-primario',
    exito: 'border-exito text-exito',
    peligro: 'border-peligro text-peligro',
    aviso: 'border-aviso text-aviso',
};

/** Etiqueta de estado (activo, anulado, pagado...). */
export function Insignia({ tono = 'neutro', children }: { tono?: Tono; children: ReactNode }) {
    return <span className={`inline-flex items-center rounded-full border bg-superficie-2 px-2.5 py-0.5 text-xs font-semibold ${tonos[tono]}`}>{children}</span>;
}
