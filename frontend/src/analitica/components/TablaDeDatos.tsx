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
        <details className="mt-3 small">
            <summary className="text-secondary" style={{ cursor: 'pointer' }}>
                <i className="bi bi-table me-1" aria-hidden />
                Ver datos en tabla
            </summary>
            <div className="table-responsive mt-2" style={{ maxHeight: '18rem', overflowY: 'auto' }}>
                <table className="table table-sm tabla-compacta align-middle mb-0">
                    <caption className="visually-hidden">{titulo}</caption>
                    <thead className="table-light">
                        <tr>
                            {columnas.map((columna, indice) => (
                                <th key={columna} scope="col" className={indice > 0 ? 'text-end' : undefined}>
                                    {columna}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {filas.map((fila, i) => (
                            <tr key={i}>
                                {fila.map((celda, j) =>
                                    j === 0 ? (
                                        <th key={j} scope="row" className="fw-normal">
                                            {celda}
                                        </th>
                                    ) : (
                                        <td key={j} className="text-end font-monospace">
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
