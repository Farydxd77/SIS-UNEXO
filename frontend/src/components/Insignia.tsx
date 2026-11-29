import type { ReactNode } from 'react';

type Tono = 'neutro' | 'primario' | 'exito' | 'peligro' | 'aviso' | 'info' | 'claro';

const clases: Record<Tono, string> = {
    neutro: 'text-bg-secondary',
    primario: 'text-bg-primary',
    exito: 'text-bg-success',
    peligro: 'text-bg-danger',
    aviso: 'text-bg-warning',
    info: 'text-bg-info',
    claro: 'text-bg-light border',
};

/** Badge de Bootstrap para estados (activo, anulado, pagado...). */
export function Insignia({ tono = 'neutro', children }: { tono?: Tono; children: ReactNode }) {
    return <span className={`badge ${clases[tono]}`}>{children}</span>;
}
