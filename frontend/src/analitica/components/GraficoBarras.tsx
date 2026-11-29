import { COLORES, formatearNumero } from './utilidades';

export interface DatoBarra {
    etiqueta: string;
    valor: number;
    detalle?: string;
}

interface Props {
    titulo: string;
    datos: DatoBarra[];
    color?: string;
    formato?: (valor: number) => string;
    vacio?: string;
}

/**
 * Barras horizontales para rankings (programas, paginas, recursos).
 * Es una lista con el valor escrito al lado: se lee sin depender del color
 * ni del largo de la barra, y se adapta a cualquier ancho de pantalla.
 */
export function GraficoBarras({ titulo, datos, color = COLORES.azul, formato = formatearNumero, vacio = 'Todavía no hay datos.' }: Props) {
    const maximo = Math.max(1, ...datos.map((d) => d.valor));

    if (datos.length === 0) {
        return <p className="text-center text-secondary small py-4 mb-0">{vacio}</p>;
    }

    return (
        <ol className="list-unstyled mb-0" aria-label={titulo}>
            {datos.map((dato, i) => (
                <li key={dato.etiqueta} className={`small ${i < datos.length - 1 ? 'mb-3' : ''}`}>
                    <div className="d-flex justify-content-between align-items-baseline gap-3 mb-1">
                        <span className="text-truncate min-w-0" title={dato.etiqueta}>
                            {dato.etiqueta}
                            {dato.detalle && <span className="text-secondary ms-1">&middot; {dato.detalle}</span>}
                        </span>
                        <span className="fw-semibold text-nowrap">{formato(dato.valor)}</span>
                    </div>
                    <svg className="d-block w-100" height="10" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden>
                        <rect x="0" y="0" width="100" height="10" rx="5" fill={COLORES.borde} />
                        <rect x="0" y="0" width={(dato.valor / maximo) * 100} height="10" rx="5" fill={color} />
                    </svg>
                </li>
            ))}
        </ol>
    );
}
