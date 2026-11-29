import { reglas, type Regla } from '@/lib/validacion';
import type { DatosModulo, DatosPrograma } from './tipos';

/** Reglas numericas del catalogo (RN 2.10: horas > 0 y precio >= 0). */
export const reglasCatalogo = {
    enteroPositivo:
        (campo: string): Regla =>
        (valor) =>
            valor.trim() !== '' && (!/^\d+$/.test(valor.trim()) || Number(valor) < 1) ? `${campo} deben ser un número entero mayor que cero.` : null,

    montoNoNegativo:
        (campo: string): Regla =>
        (valor) =>
            valor.trim() !== '' && (!/^\d+([.,]\d{1,2})?$/.test(valor.trim()) || Number(valor.replace(',', '.')) < 0)
                ? `${campo} debe ser un monto válido (sin negativos, hasta 2 decimales).`
                : null,
};

export function esquemaPrograma(): Partial<Record<keyof DatosPrograma, Regla[]>> {
    return {
        codigo: [reglas.requerido('El código del programa'), reglas.maximo('El código', 50)],
        nombre: [reglas.requerido('El nombre del programa'), reglas.maximo('El nombre', 255)],
        precio_contado: [reglas.requerido('El precio al contado'), reglasCatalogo.montoNoNegativo('El precio al contado')],
    };
}

type CamposTextoModulo = Omit<DatosModulo, 'se_oferta_por_separado'>;

export function esquemaModulo(): Partial<Record<keyof CamposTextoModulo, Regla[]>> {
    return {
        codigo: [reglas.requerido('El código del módulo'), reglas.maximo('El código', 50)],
        nombre: [reglas.requerido('El nombre del módulo'), reglas.maximo('El nombre', 255)],
        horas: [reglas.requerido('El campo horas'), reglasCatalogo.enteroPositivo('Las horas')],
        precio: [reglas.requerido('El precio'), reglasCatalogo.montoNoNegativo('El precio')],
    };
}

/** Normaliza "12,50" a "12.50" antes de enviar a la API. */
export function normalizarMonto(valor: string): string {
    return valor.trim().replace(',', '.');
}
