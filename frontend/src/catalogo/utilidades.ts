import { erroresDeCampo, mensajeDeError } from '@/lib/errores';

const numero = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Como number_format($monto, 2) de las vistas Blade: "1,250.00". */
export function formatoMonto(monto: number | string | null | undefined): string {
    return numero.format(Number(monto ?? 0));
}

/** Primer mensaje de validacion del servidor o, si no hay, el mensaje general. */
export function mensajeDeFallo(error: unknown): string {
    return Object.values(erroresDeCampo(error))[0] ?? mensajeDeError(error);
}
