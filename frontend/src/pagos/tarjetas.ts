import type { Regla } from '@/lib/validacion';
import type { EstadoCuota, EstadoPago, EstadoPlan, Marca } from './tipos';

/**
 * Validacion de tarjetas en el cliente (misma logica que App\Services\PasarelaPagoSimulada).
 * El servidor vuelve a validar todo y nunca guarda el numero completo ni el CVV.
 */
export function soloDigitos(valor: string): string {
    return valor.replace(/\D/g, '');
}

export function cumpleLuhn(numero: string): boolean {
    const digitos = soloDigitos(numero);
    if (digitos.length < 12 || digitos.length > 19) {
        return false;
    }

    let suma = 0;
    let duplicar = false;
    for (let i = digitos.length - 1; i >= 0; i--) {
        let digito = Number(digitos[i]);
        if (duplicar) {
            digito *= 2;
            if (digito > 9) {
                digito -= 9;
            }
        }
        suma += digito;
        duplicar = !duplicar;
    }

    return suma % 10 === 0;
}

export function detectarMarca(numero: string): Marca | null {
    const digitos = soloDigitos(numero);
    if (/^4/.test(digitos)) {
        return 'visa';
    }
    if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digitos)) {
        return 'mastercard';
    }
    if (/^3[47]/.test(digitos)) {
        return 'amex';
    }
    return null;
}

/** "4111111111111111" -> "4111 1111 1111 1111" (Amex: 4-6-5). */
export function formatearNumero(numero: string): string {
    const digitos = soloDigitos(numero).slice(0, 19);
    if (detectarMarca(digitos) === 'amex') {
        return [digitos.slice(0, 4), digitos.slice(4, 10), digitos.slice(10, 15)].filter(Boolean).join(' ');
    }
    return digitos.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export const nombresMarca: Record<Marca, string> = {
    visa: 'Visa',
    mastercard: 'Mastercard',
    amex: 'American Express',
};

export const reglasTarjeta = {
    numero: (): Regla => (valor) => {
        if (valor.trim() === '') {
            return null;
        }
        if (!cumpleLuhn(valor)) {
            return 'El número de tarjeta no es válido.';
        }
        if (!detectarMarca(valor)) {
            return 'Solo se aceptan tarjetas Visa, Mastercard o American Express.';
        }
        return null;
    },

    cvv:
        (numero: string): Regla =>
        (valor) => {
            if (valor === '') {
                return null;
            }
            const largo = detectarMarca(numero) === 'amex' ? 4 : 3;
            return new RegExp(`^\\d{${largo}}$`).test(valor) ? null : `El CVV debe tener ${largo} dígitos para esta tarjeta.`;
        },

    /** Acepta "MM/AA". */
    vencimiento: (): Regla => (valor) => {
        if (valor === '') {
            return null;
        }
        const partes = leerVencimiento(valor);
        if (!partes) {
            return 'Escribe el vencimiento como MM/AA.';
        }
        const hoy = new Date();
        const vence = partes.anio * 12 + partes.mes;
        const actual = hoy.getFullYear() * 12 + hoy.getMonth() + 1;
        return vence < actual ? 'La tarjeta está vencida.' : null;
    },
};

export function leerVencimiento(valor: string): { mes: number; anio: number } | null {
    const coincide = /^(\d{2})\s*\/\s*(\d{2})$/.exec(valor.trim());
    if (!coincide) {
        return null;
    }
    const mes = Number(coincide[1]);
    if (mes < 1 || mes > 12) {
        return null;
    }
    return { mes, anio: 2000 + Number(coincide[2]) };
}

type Tono = 'neutro' | 'primario' | 'exito' | 'peligro' | 'aviso';

export const estadoPago: Record<EstadoPago, { texto: string; tono: Tono }> = {
    aprobado: { texto: 'Aprobado', tono: 'exito' },
    rechazado: { texto: 'Rechazado', tono: 'peligro' },
    pendiente: { texto: 'Pendiente', tono: 'aviso' },
};

export const estadoCuota: Record<EstadoCuota, { texto: string; tono: Tono }> = {
    pendiente: { texto: 'Pendiente', tono: 'aviso' },
    pagada: { texto: 'Pagada', tono: 'exito' },
    vencida: { texto: 'Vencida', tono: 'peligro' },
};

export const estadoPlan: Record<EstadoPlan, { texto: string; tono: Tono }> = {
    vigente: { texto: 'Vigente', tono: 'primario' },
    completado: { texto: 'Completado', tono: 'exito' },
    cancelado: { texto: 'Cancelado', tono: 'neutro' },
};

const fechaHora = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeStyle: 'short' });

export function formatearFechaHora(valor: string | null): string {
    return valor ? fechaHora.format(new Date(valor)) : '—';
}
