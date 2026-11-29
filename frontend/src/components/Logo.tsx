/**
 * Logo de UNEXO en vector: la U con la red de nodos y la palabra NEXO.
 * Mismo dibujo que el componente Blade original (x-logo).
 */
interface Props {
    variante?: 'horizontal' | 'vertical';
    alto?: number;
    lema?: boolean;
    tono?: 'oscuro' | 'claro';
}

const NODOS: [number, number, 'turquesa' | 'azul' | 'rojo'][] = [
    [398, 55, 'turquesa'], [275, 132, 'turquesa'], [268, 297, 'turquesa'],
    [307, 210, 'azul'], [386, 185, 'azul'], [332, 338, 'azul'],
    [462, 184, 'rojo'], [382, 289, 'rojo'],
];

const LINEAS_AZULES: [number, number, number, number][] = [
    [398, 55, 275, 132], [398, 55, 386, 185], [398, 55, 307, 210], [398, 55, 430, 120],
    [275, 132, 307, 210], [275, 132, 268, 297], [275, 132, 386, 185],
    [307, 210, 386, 185], [307, 210, 268, 297], [307, 210, 332, 338], [307, 210, 382, 289],
    [386, 185, 268, 297], [386, 185, 382, 289], [268, 297, 332, 338], [332, 338, 382, 289],
];

const LINEAS_ROJAS: [number, number, number, number][] = [
    [430, 120, 462, 184], [386, 185, 462, 184], [462, 184, 382, 289],
];

export function Logo({ variante = 'horizontal', alto = 40, lema = false, tono = 'oscuro' }: Props) {
    const claro = tono === 'claro';
    const colores = {
        azul: claro ? '#ffffff' : '#0b2a4a',
        linea: claro ? 'rgba(255,255,255,.85)' : '#0b2a4a',
        turquesa: '#14a8ad',
        rojo: '#e3242b',
    };

    return (
        <span className={`logo logo-${variante} logo-${tono}`}>
            <svg className="logo-u" viewBox="170 30 305 410" style={{ height: alto, width: 'auto' }} role="img" aria-label="UNEXO">
                <path d="M180,125 H232 V350 L255,373 H391 L414,350 V125 H466 V385 L423,428 H223 L180,385 Z" fill={colores.azul} />
                {LINEAS_AZULES.map(([x1, y1, x2, y2]) => (
                    <line key={`a${x1}-${y1}-${x2}-${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={colores.linea} strokeWidth={7} />
                ))}
                {LINEAS_ROJAS.map(([x1, y1, x2, y2]) => (
                    <line key={`r${x1}-${y1}-${x2}-${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={colores.rojo} strokeWidth={7} />
                ))}
                {NODOS.map(([cx, cy, color]) => (
                    <circle key={`n${cx}-${cy}`} cx={cx} cy={cy} r={19} fill={colores[color]} />
                ))}
            </svg>
            <span className="logo-texto" aria-hidden>
                <span className="logo-nexo" style={{ fontSize: Math.round(alto * 0.62) }}>
                    <span className="ne">NE</span>
                    <span className="xo">XO</span>
                </span>
                {lema && (
                    <span className="logo-lema">
                        Unidad de Emprendimiento
                        <br />y Tecnología Avanzada
                    </span>
                )}
            </span>
        </span>
    );
}
