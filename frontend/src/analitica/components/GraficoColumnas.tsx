import { useId, useState } from 'react';
import { TablaDeDatos } from './TablaDeDatos';
import { COLORES, formatearCompacto, formatearNumero, topeEje } from './utilidades';

export interface DatoColumna {
    etiqueta: string;
    valor: number;
}

interface Props {
    titulo: string;
    datos: DatoColumna[];
    color?: string;
    /** Formato del valor en tooltip y tabla (moneda, porcentaje...). */
    formato?: (valor: number) => string;
    nombreValor?: string;
}

const ANCHO = 640;
const ALTO = 240;
const MARGEN = { arriba: 16, derecha: 8, abajo: 28, izquierda: 44 };

/**
 * Columnas verticales en SVG (series en el tiempo: matriculas o ingresos por mes).
 * Una sola serie y un solo tono: la altura codifica la magnitud.
 */
export function GraficoColumnas({ titulo, datos, color = COLORES.azul, formato = formatearNumero, nombreValor = 'Total' }: Props) {
    const idTitulo = useId();
    const [activo, setActivo] = useState<number | null>(null);

    const tope = topeEje(Math.max(0, ...datos.map((d) => d.valor)));
    const anchoUtil = ANCHO - MARGEN.izquierda - MARGEN.derecha;
    const altoUtil = ALTO - MARGEN.arriba - MARGEN.abajo;
    const paso = anchoUtil / Math.max(1, datos.length);
    const anchoBarra = Math.max(4, Math.min(36, paso * 0.6));
    const y = (valor: number) => MARGEN.arriba + altoUtil - (valor / tope) * altoUtil;
    const cadaCuanto = Math.ceil(datos.length / 12);
    const total = datos.reduce((suma, d) => suma + d.valor, 0);

    return (
        <figure>
            <svg
                viewBox={`0 0 ${ANCHO} ${ALTO}`}
                className="d-block w-100 h-auto"
                role="img"
                aria-labelledby={idTitulo}
                onMouseLeave={() => setActivo(null)}
            >
                <title id={idTitulo}>{`${titulo}. ${datos.length} períodos, total ${formato(total)}.`}</title>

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

                {datos.map((dato, i) => {
                    const x = MARGEN.izquierda + paso * i + paso / 2;
                    const alto = Math.max(dato.valor > 0 ? 2 : 0, MARGEN.arriba + altoUtil - y(dato.valor));
                    const esActivo = activo === i;

                    return (
                        <g key={dato.etiqueta}>
                            <rect
                                x={x - anchoBarra / 2}
                                y={MARGEN.arriba + altoUtil - alto}
                                width={anchoBarra}
                                height={alto}
                                rx={Math.min(4, anchoBarra / 2)}
                                fill={color}
                                opacity={activo === null || esActivo ? 1 : 0.45}
                            />
                            {(i % cadaCuanto === 0 || esActivo) && (
                                <text x={x} y={ALTO - 8} textAnchor="middle" fontSize={11} fill={esActivo ? COLORES.texto : COLORES.suave}>
                                    {dato.etiqueta}
                                </text>
                            )}
                            {esActivo && (
                                <text x={x} y={Math.max(12, MARGEN.arriba + altoUtil - alto - 6)} textAnchor="middle" fontSize={12} fontWeight={700} fill={COLORES.texto}>
                                    {formato(dato.valor)}
                                </text>
                            )}
                            {/* Zona de toque mas grande que la barra. */}
                            <rect
                                x={x - paso / 2}
                                y={MARGEN.arriba}
                                width={paso}
                                height={altoUtil}
                                fill="transparent"
                                onMouseEnter={() => setActivo(i)}
                                onTouchStart={() => setActivo(i)}
                            >
                                <title>{`${dato.etiqueta}: ${formato(dato.valor)}`}</title>
                            </rect>
                        </g>
                    );
                })}
            </svg>
            <TablaDeDatos titulo={titulo} columnas={['Período', nombreValor]} filas={datos.map((d) => [d.etiqueta, formato(d.valor)])} />
        </figure>
    );
}
