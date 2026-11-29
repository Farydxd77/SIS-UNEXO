import type { ReactNode } from 'react';

export function EncabezadoPagina({ titulo, descripcion, acciones }: { titulo: string; descripcion?: string; acciones?: ReactNode }) {
    return (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 className="text-2xl font-bold text-texto sm:text-3xl">{titulo}</h1>
                {descripcion && <p className="mt-1 text-texto-suave">{descripcion}</p>}
            </div>
            {acciones}
        </div>
    );
}
