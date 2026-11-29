/**
 * Version en tabla de los datos de un grafico (alternativa accesible:
 * lectores de pantalla, impresion o quien no distingue colores).
 */
export function TablaDeDatos({
    titulo,
    columnas,
    filas,
}: {
    titulo: string;
    columnas: string[];
    filas: (string | number)[][];
}) {
    return (
        <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-texto-suave hover:text-texto">Ver datos en tabla</summary>
            <div className="mt-2 max-h-72 overflow-auto rounded-tema border border-borde">
                <table className="w-full text-left">
                    <caption className="sr-only">{titulo}</caption>
                    <thead className="sticky top-0 bg-superficie-2 text-texto-suave">
                        <tr>
                            {columnas.map((columna, indice) => (
                                <th key={columna} scope="col" className={`px-3 py-2 font-semibold ${indice > 0 ? 'text-right' : ''}`}>
                                    {columna}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-borde">
                        {filas.map((fila, i) => (
                            <tr key={i}>
                                {fila.map((celda, j) =>
                                    j === 0 ? (
                                        <th key={j} scope="row" className="px-3 py-1.5 font-normal">
                                            {celda}
                                        </th>
                                    ) : (
                                        <td key={j} className="px-3 py-1.5 text-right tabular-nums">
                                            {celda}
                                        </td>
                                    ),
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </details>
    );
}
