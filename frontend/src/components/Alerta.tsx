import type { ReactNode } from 'react';

type Tipo = 'exito' | 'peligro' | 'aviso' | 'info';

const estilos: Record<Tipo, string> = {
    exito: 'border-exito text-exito',
    peligro: 'border-peligro text-peligro',
    aviso: 'border-aviso text-aviso',
    info: 'border-primario text-primario',
};

export function Alerta({ tipo = 'info', children }: { tipo?: Tipo; children: ReactNode }) {
    return (
        <div
            role={tipo === 'peligro' ? 'alert' : 'status'}
            className={`rounded-tema border-l-4 bg-superficie-2 px-4 py-3 ${estilos[tipo]}`}
        >
            {children}
        </div>
    );
}
