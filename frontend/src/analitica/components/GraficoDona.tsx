import { useId, useState } from 'react';
import { COLORES, formatearNumero, ORDEN_CATEGORICO } from './utilidades';

export interface SegmentoDona {
    etiqueta: string;
    valor: number;
    color?: string;
}

interface Props {
    titulo: string;
    datos: SegmentoDona[];
    /** Texto bajo el total del centro. */
    unidad?: string;
}

const RADIO = 60;
const GROSOR = 22;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;

/**
 * Dona en SVG (partes de un todo). La leyenda lista cada categoria con su
 * valor y porcentaje: es a la vez la alternativa en texto del grafico.
 */
export function GraficoDona({ titulo, datos, unidad = 'en total' }: Props) {
    const idTitulo = useId();
    const [activo, setActivo] = useState<number | null>(null);
    const total = datos.reduce((suma, d) => suma + d.valor, 0);
    const colorDe = (i: number) => datos[i].color ?? ORDEN_CATEGORICO[i % ORDEN_CATEGORICO.length];
    const porcentaje = (valor: number) => (total > 0 ? Math.round((valor * 1000) / total) / 10 : 0);

    let acumulado = 0;
    // Espacio de 2px entre segmentos (solo si hay mas de uno con valor).
    const conValor = datos.filter((d) => d.valor > 0).length;
    const separacion = conValor > 1 ? 2 : 0;

    return (
        <figure className="d-flex flex-column flex-sm-row align-items-center gap-4 mb-0">
            <svg viewBox="0 0 160 160" width="160" height="160" className="flex-shrink-0" role="img" aria-labelledby={idTitulo}>
                <title id={idTitulo}>
                    {`${titulo}: ${datos.map((d) => `${d.etiqueta} ${formatearNumero(d.valor)} (${porcentaje(d.valor)} %)`).join(', ')}.`}
                </title>
                <circle cx="80" cy="80" r={RADIO} fill="none" stroke={COLORES.borde} strokeWidth={GROSOR} />
                {total > 0 &&
                    datos.map((dato, i) => {
                        const largo = (dato.valor / total) * CIRCUNFERENCIA;
                        const inicio = acumulado;
                        acumulado += largo;
                        if (dato.valor <= 0) {
                            return null;
                        }
                        return (
                            <circle
                                key={dato.etiqueta}
                                cx="80"
                                cy="80"
                                r={RADIO}
                                fill="none"
                                stroke={colorDe(i)}
                                strokeWidth={activo === i ? GROSOR + 4 : GROSOR}
                                strokeDasharray={`${Math.max(0, largo - separacion)} ${CIRCUNFERENCIA}`}
                                strokeDashoffset={-inicio}
                                transform="rotate(-90 80 80)"
                                opacity={activo === null || activo === i ? 1 : 0.4}
                                onMouseEnter={() => setActivo(i)}
                                onMouseLeave={() => setActivo(null)}
                            >
                                <title>{`${dato.etiqueta}: ${formatearNumero(dato.valor)} (${porcentaje(dato.valor)} %)`}</title>
                            </circle>
                        );
                    })}
                <text x="80" y="80" textAnchor="middle" fontSize="24" fontWeight="800" fill={COLORES.texto}>
                    {formatearNumero(activo === null ? total : datos[activo].valor)}
                </text>
                <text x="80" y="98" textAnchor="middle" fontSize="10" fill={COLORES.suave}>
                    {activo === null ? unidad : datos[activo].etiqueta}
                </text>
            </svg>

            <ul className="list-unstyled small w-100 mb-0" aria-label={`Detalle: ${titulo}`}>
                {datos.map((dato, i) => (
                    <li
                        key={dato.etiqueta}
                        className="d-flex justify-content-between align-items-center gap-3 px-2 py-1 rounded"
                        style={activo === i ? { background: 'var(--turquesa-suave)' } : undefined}
                        onMouseEnter={() => setActivo(i)}
                        onMouseLeave={() => setActivo(null)}
                    >
                        <span className="d-flex align-items-center gap-2">
                            <span className="flex-shrink-0 rounded-1" style={{ width: 12, height: 12, background: colorDe(i) }} aria-hidden />
                            {dato.etiqueta}
                        </span>
                        <span className="text-nowrap">
                            <strong>{formatearNumero(dato.valor)}</strong>
                            <span className="text-secondary ms-1">({porcentaje(dato.valor)} %)</span>
                        </span>
                    </li>
                ))}
            </ul>
        </figure>
    );
}
