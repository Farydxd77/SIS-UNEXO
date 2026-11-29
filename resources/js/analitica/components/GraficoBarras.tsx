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
export function GraficoBarras({ titulo, datos, color = COLORES.primario, formato = formatearNumero, vacio = 'Todavía no hay datos.' }: Props) {
    const maximo = Math.max(1, ...datos.map((d) => d.valor));

    if (datos.length === 0) {
        return <p className="py-6 text-center text-sm text-texto-suave">{vacio}</p>;
    }

    return (
        <ol className="space-y-3" aria-label={titulo}>
            {datos.map((dato) => (
                <li key={dato.etiqueta} className="text-sm">
                    <div className="mb-1 flex items-baseline justify-between gap-3">
                        <span className="min-w-0 truncate text-texto" title={dato.etiqueta}>
                            {dato.etiqueta}
                            {dato.detalle && <span className="ml-1 text-texto-suave">· {dato.detalle}</span>}
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums text-texto">{formato(dato.valor)}</span>
                    </div>
                    <svg className="block h-2.5 w-full" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden>
                        <rect x="0" y="0" width="100" height="10" rx="2" fill={COLORES.borde} opacity={0.45} />
                        <rect x="0" y="0" width={(dato.valor / maximo) * 100} height="10" rx="2" fill={color} />
                    </svg>
                </li>
            ))}
        </ol>
    );
}
