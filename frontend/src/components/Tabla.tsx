import type { ReactNode } from 'react';

export interface Columna<T> {
    titulo: string;
    celda: (fila: T) => ReactNode;
    className?: string;
}

interface Props<T> {
    columnas: Columna<T>[];
    filas: T[];
    clave: (fila: T) => string | number;
    vacio?: string;
}

/** Tabla responsive (scroll horizontal propio, nunca el de la pagina). */
export function Tabla<T>({ columnas, filas, clave, vacio = 'No hay registros para mostrar.' }: Props<T>) {
    return (
        <div className="overflow-x-auto rounded-tema border border-borde">
            <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-superficie-2 text-texto-suave">
                    <tr>
                        {columnas.map((columna) => (
                            <th key={columna.titulo} scope="col" className={`px-4 py-3 font-semibold ${columna.className ?? ''}`}>
                                {columna.titulo}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-borde bg-superficie">
                    {filas.length === 0 && (
                        <tr>
                            <td colSpan={columnas.length} className="px-4 py-8 text-center text-texto-suave">
                                {vacio}
                            </td>
                        </tr>
                    )}
                    {filas.map((fila) => (
                        <tr key={clave(fila)} className="hover:bg-superficie-2/60">
                            {columnas.map((columna) => (
                                <td key={columna.titulo} className={`px-4 py-3 ${columna.className ?? ''}`}>
                                    {columna.celda(fila)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
