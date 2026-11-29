/**
 * Utilidades compartidas por los graficos SVG propios de la feature.
 * Los colores SIEMPRE salen de las variables CSS de UNEXO (public/css/unexo.css),
 * asi respetan el tema (adultos / jovenes / ninos), el modo noche y el alto contraste.
 */
export const COLORES = {
    azul: 'var(--azul)',
    turquesa: 'var(--turquesa)',
    turquesaTexto: 'var(--turquesa-texto)',
    rojo: 'var(--rojo)',
    navy: 'var(--navy)',
    navyClaro: 'var(--navy-3)',
    enlace: 'var(--enlace)',
    suave: 'var(--texto-2)',
    borde: 'var(--linea)',
    bordeFuerte: 'var(--linea-2)',
    texto: 'var(--texto)',
    superficie: 'var(--superficie, #fff)',
} as const;

/**
 * Orden fijo de colores para categorias (nunca se recicla segun el ranking):
 * los colores del logo, del mas fuerte al mas neutro.
 */
export const ORDEN_CATEGORICO = [COLORES.azul, COLORES.turquesa, COLORES.rojo, COLORES.navyClaro, COLORES.enlace, COLORES.suave];

const numero = new Intl.NumberFormat('es-BO');
const compacto = new Intl.NumberFormat('es-BO', { notation: 'compact', maximumFractionDigits: 1 });
const meses = new Intl.DateTimeFormat('es-BO', { month: 'short', year: '2-digit' });
const dias = new Intl.DateTimeFormat('es-BO', { day: '2-digit', month: 'short' });

export function formatearNumero(valor: number): string {
    return numero.format(valor);
}

export function formatearCompacto(valor: number): string {
    return compacto.format(valor);
}

/** "2026-05" -> "may 26" */
export function etiquetaMes(valor: string): string {
    const [anio, mes] = valor.split('-').map(Number);
    return meses.format(new Date(anio, mes - 1, 1));
}

/** "2026-05-14" -> "14 may" */
export function etiquetaDia(valor: string): string {
    const [anio, mes, dia] = valor.split('-').map(Number);
    return dias.format(new Date(anio, mes - 1, dia));
}

/** Tope "redondo" del eje Y para que las lineas de guia caigan en numeros limpios. */
export function topeEje(maximo: number, divisiones = 4): number {
    if (maximo <= 0) {
        return divisiones;
    }

    const paso = maximo / divisiones;
    const magnitud = 10 ** Math.floor(Math.log10(paso));
    const normalizado = paso / magnitud;
    const redondo = normalizado <= 1 ? 1 : normalizado <= 2 ? 2 : normalizado <= 5 ? 5 : 10;

    return Math.max(divisiones, redondo * magnitud * divisiones);
}
