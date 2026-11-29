import type { ReactNode } from 'react';

const BASES = ['#0b2a4a', '#0b7b80', '#1a4675', '#14606b', '#123760', '#0e6f86', '#24507a', '#0f4c5c'];

/** Una celda de 60x60 que se repite: triangulos, rombos o circulos superpuestos. */
function patron(semilla: number, base: string): string {
    const variante = Math.floor(semilla / BASES.length) % 3;
    let figuras = '';

    for (let fila = 0; fila < 3; fila++) {
        for (let col = 0; col < 3; col++) {
            const alfa = ((semilla * 7 + fila * 3 + col * 5) % 9) / 60 + 0.02;
            const claro = (fila + col + semilla) % 2 === 0;
            const x = col * 20;
            const y = fila * 20;
            const relleno = `${claro ? 'rgba(255,255,255,' : 'rgba(0,0,0,'}${alfa})`;

            if (variante === 0) {
                figuras +=
                    (fila + col) % 2 === 0
                        ? `<polygon points='${x},${y + 20} ${x + 10},${y} ${x + 20},${y + 20}' fill='${relleno}'/>`
                        : `<polygon points='${x},${y} ${x + 10},${y + 20} ${x + 20},${y}' fill='${relleno}'/>`;
            } else if (variante === 1) {
                figuras += `<polygon points='${x + 10},${y} ${x + 20},${y + 10} ${x + 10},${y + 20} ${x},${y + 10}' fill='${relleno}'/>`;
            } else {
                figuras += `<circle cx='${x + 10}' cy='${y + 10}' r='14' fill='${relleno}'/>`;
            }
        }
    }

    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60'><rect width='60' height='60' fill='${base}'/>${figuras}</svg>`;

    return `data:image/svg+xml;base64,${btoa(svg)}`;
}

/**
 * Imagen por defecto de un curso, como las de Moodle (components/curso-imagen):
 * un patron geometrico en tonos apagados, distinto y estable para cada id.
 */
export function CursoImagen({ semilla = 0, alto = 110, ancho, className = '', children }: { semilla?: number; alto?: number; ancho?: number; className?: string; children?: ReactNode }) {
    const base = BASES[semilla % BASES.length];

    return (
        <div
            className={`curso-imagen position-relative ${className}`.trim()}
            style={{
                height: `${alto}px`,
                width: ancho ? `${ancho}px` : undefined,
                backgroundColor: base,
                backgroundImage: `url('${patron(semilla, base)}')`,
                backgroundSize: '60px 60px',
            }}
        >
            {children}
        </div>
    );
}
