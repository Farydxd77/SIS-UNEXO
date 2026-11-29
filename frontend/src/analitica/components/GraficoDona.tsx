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
        <figure className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
            <svg viewBox="0 0 160 160" className="size-40 shrink-0" role="img" aria-labelledby={idTitulo}>
                <title id={idTitulo}>
                    {`${titulo}: ${datos.map((d) => `${d.etiqueta} ${formatearNumero(d.valor)} (${porcentaje(d.valor)} %)`).join(', ')}.`}
                </title>
                <circle cx="80" cy="80" r={RADIO} fill="none" stroke={COLORES.borde} strokeWidth={GROSOR} opacity={0.5} />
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

            <ul className="w-full space-y-1.5 text-sm" aria-label={`Detalle: ${titulo}`}>
                {datos.map((dato, i) => (
                    <li
                        key={dato.etiqueta}
                        className={`flex items-center justify-between gap-3 rounded-tema px-2 py-1 ${activo === i ? 'bg-superficie-2' : ''}`}
                        onMouseEnter={() => setActivo(i)}
                        onMouseLeave={() => setActivo(null)}
                    >
                        <span className="flex items-center gap-2 text-texto">
                            <span className="size-3 shrink-0 rounded-sm" style={{ background: colorDe(i) }} aria-hidden />
                            {dato.etiqueta}
                        </span>
                        <span className="tabular-nums text-texto">
                            <strong>{formatearNumero(dato.valor)}</strong>
                            <span className="ml-1 text-texto-suave">({porcentaje(dato.valor)} %)</span>
                        </span>
                    </li>
                ))}
            </ul>
        </figure>
    );
}
