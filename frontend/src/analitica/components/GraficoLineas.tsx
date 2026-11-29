import { useId, useRef, useState, type PointerEvent } from 'react';
import { TablaDeDatos } from './TablaDeDatos';
import { COLORES, formatearCompacto, formatearNumero, topeEje } from './utilidades';

export interface SerieLinea {
    nombre: string;
    color: string;
    valores: number[];
    /** Trazo punteado: identifica la serie sin depender solo del color. */
    punteada?: boolean;
}

interface Props {
    titulo: string;
    categorias: string[];
    series: SerieLinea[];
}

const ANCHO = 640;
const ALTO = 240;
const MARGEN = { arriba: 16, derecha: 12, abajo: 28, izquierda: 40 };

/**
 * Lineas en SVG con cursor vertical y tooltip (todas las series comparten un eje).
 */
export function GraficoLineas({ titulo, categorias, series }: Props) {
    const idTitulo = useId();
    const svgRef = useRef<SVGSVGElement>(null);
    const [activo, setActivo] = useState<number | null>(null);

    const tope = topeEje(Math.max(0, ...series.flatMap((s) => s.valores)));
    const anchoUtil = ANCHO - MARGEN.izquierda - MARGEN.derecha;
    const altoUtil = ALTO - MARGEN.arriba - MARGEN.abajo;
    const x = (i: number) => MARGEN.izquierda + (categorias.length <= 1 ? anchoUtil / 2 : (anchoUtil * i) / (categorias.length - 1));
    const y = (valor: number) => MARGEN.arriba + altoUtil - (valor / tope) * altoUtil;
    const cadaCuanto = Math.ceil(categorias.length / 7);

    const alMover = (evento: PointerEvent<SVGRectElement>) => {
        const caja = svgRef.current?.getBoundingClientRect();
        if (!caja || categorias.length === 0) {
            return;
        }
        const enViewBox = ((evento.clientX - caja.left) / caja.width) * ANCHO;
        const relativo = (enViewBox - MARGEN.izquierda) / anchoUtil;
        setActivo(Math.min(categorias.length - 1, Math.max(0, Math.round(relativo * (categorias.length - 1)))));
    };

    const totales = series.map((s) => `${s.nombre}: ${formatearNumero(s.valores.reduce((a, b) => a + b, 0))}`).join(', ');
    const anchoTooltip = 150;
    const xTooltip = activo === null ? 0 : Math.min(ANCHO - MARGEN.derecha - anchoTooltip, Math.max(MARGEN.izquierda, x(activo) + 10));

    return (
        <figure>
            <ul className="list-unstyled d-flex flex-wrap column-gap-4 row-gap-1 small mb-2" aria-label="Leyenda">
                {series.map((serie) => (
                    <li key={serie.nombre} className="d-flex align-items-center gap-2">
                        <svg width="22" height="10" aria-hidden>
                            <line x1="1" x2="21" y1="5" y2="5" stroke={serie.color} strokeWidth="3" strokeLinecap="round" strokeDasharray={serie.punteada ? '4 3' : undefined} />
                        </svg>
                        {serie.nombre}
                    </li>
                ))}
            </ul>

            <svg ref={svgRef} viewBox={`0 0 ${ANCHO} ${ALTO}`} className="d-block w-100 h-auto" style={{ touchAction: 'pan-y' }} role="img" aria-labelledby={idTitulo}>
                <title id={idTitulo}>{`${titulo}. Totales del período: ${totales}.`}</title>

                {[0, 1, 2, 3, 4].map((i) => {
                    const valor = (tope / 4) * i;
                    return (
                        <g key={i}>
                            <line x1={MARGEN.izquierda} x2={ANCHO - MARGEN.derecha} y1={y(valor)} y2={y(valor)} stroke={i === 0 ? COLORES.bordeFuerte : COLORES.borde} strokeWidth={1} strokeDasharray={i === 0 ? undefined : '3 4'} />
                            <text x={MARGEN.izquierda - 6} y={y(valor) + 4} textAnchor="end" fontSize={11} fill={COLORES.suave}>
                                {formatearCompacto(valor)}
                            </text>
                        </g>
                    );
                })}

                {categorias.map((categoria, i) =>
                    i % cadaCuanto === 0 ? (
                        <text key={categoria} x={x(i)} y={ALTO - 8} textAnchor="middle" fontSize={11} fill={COLORES.suave}>
                            {categoria}
                        </text>
                    ) : null,
                )}

                {series.map((serie) => (
                    <polyline
                        key={serie.nombre}
                        points={serie.valores.map((valor, i) => `${x(i)},${y(valor)}`).join(' ')}
                        fill="none"
                        stroke={serie.color}
                        strokeWidth={2}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        strokeDasharray={serie.punteada ? '6 4' : undefined}
                    />
                ))}

                {activo !== null && (
                    <g pointerEvents="none">
                        <line x1={x(activo)} x2={x(activo)} y1={MARGEN.arriba} y2={MARGEN.arriba + altoUtil} stroke={COLORES.suave} strokeWidth={1} />
                        {series.map((serie) => (
                            <circle key={serie.nombre} cx={x(activo)} cy={y(serie.valores[activo] ?? 0)} r={4.5} fill={serie.color} stroke={COLORES.superficie} strokeWidth={2} />
                        ))}
                        <rect x={xTooltip} y={MARGEN.arriba} width={anchoTooltip} height={22 + series.length * 18} rx={6} fill={COLORES.superficie} stroke={COLORES.borde} />
                        <text x={xTooltip + 10} y={MARGEN.arriba + 16} fontSize={12} fontWeight={700} fill={COLORES.texto}>
                            {categorias[activo]}
                        </text>
                        {series.map((serie, i) => (
                            <g key={serie.nombre}>
                                <rect x={xTooltip + 10} y={MARGEN.arriba + 26 + i * 18} width={10} height={4} rx={2} fill={serie.color} />
                                <text x={xTooltip + 26} y={MARGEN.arriba + 32 + i * 18} fontSize={11} fill={COLORES.texto}>
                                    {`${serie.nombre}: ${formatearNumero(serie.valores[activo] ?? 0)}`}
                                </text>
                            </g>
                        ))}
                    </g>
                )}

                <rect
                    x={MARGEN.izquierda}
                    y={MARGEN.arriba}
                    width={anchoUtil}
                    height={altoUtil}
                    fill="transparent"
                    onPointerMove={alMover}
                    onPointerDown={alMover}
                    onPointerLeave={() => setActivo(null)}
                />
            </svg>

            <TablaDeDatos
                titulo={titulo}
                columnas={['Fecha', ...series.map((s) => s.nombre)]}
                filas={categorias.map((categoria, i) => [categoria, ...series.map((s) => formatearNumero(s.valores[i] ?? 0))])}
            />
        </figure>
    );
}
