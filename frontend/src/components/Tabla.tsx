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
    /** Clase extra por fila, p. ej. 'table-secondary' para los inactivos. */
    claseFila?: (fila: T) => string;
}

/** Tabla como en las vistas Blade: card > table-responsive > table table-hover align-middle. */
export function Tabla<T>({ columnas, filas, clave, vacio = 'No hay registros para mostrar.', claseFila }: Props<T>) {
    return (
        <div className="card">
            <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                        <tr>
                            {columnas.map((columna) => (
                                <th key={columna.titulo} scope="col" className={columna.className}>
                                    {columna.titulo}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {filas.length === 0 && (
                            <tr>
                                <td colSpan={columnas.length} className="text-center text-secondary py-4">
                                    {vacio}
                                </td>
                            </tr>
                        )}
                        {filas.map((fila) => (
                            <tr key={clave(fila)} className={claseFila?.(fila)}>
                                {columnas.map((columna) => (
                                    <td key={columna.titulo} className={columna.className}>
                                        {columna.celda(fila)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
