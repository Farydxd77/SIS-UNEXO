/**
 * Utilidades compartidas por los graficos SVG propios de la feature.
 * Los colores SIEMPRE salen de las variables CSS del tema, asi respetan
 * modo noche, alto contraste y el segmento (ninos / jovenes / adultos).
 */
export const COLORES = {
    primario: 'var(--primario)',
    acento: 'var(--acento)',
    exito: 'var(--exito)',
    peligro: 'var(--peligro)',
    aviso: 'var(--aviso)',
    suave: 'var(--texto-suave)',
    borde: 'var(--borde)',
    texto: 'var(--texto)',
    superficie: 'var(--superficie)',
} as const;

/** Orden fijo de colores para categorias (nunca se recicla segun el ranking). */
export const ORDEN_CATEGORICO = [COLORES.primario, COLORES.acento, COLORES.exito, COLORES.aviso, COLORES.peligro, COLORES.suave];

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
