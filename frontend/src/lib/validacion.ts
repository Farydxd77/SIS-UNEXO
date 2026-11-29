/**
 * Validacion en el CLIENTE con mensajes en español. Es solo una primera barrera
 * para dar respuesta inmediata: el servidor (Form Requests) siempre vuelve a validar.
 */
export type Regla = (valor: string) => string | null;

export type Errores<T> = Partial<Record<keyof T, string>>;

export const reglas = {
    requerido:
        (campo: string): Regla =>
        (valor) =>
            valor.trim() === '' ? `${campo} es obligatorio.` : null,

    correo: (): Regla => (valor) =>
        valor !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor) ? 'Escribe un correo válido.' : null,

    minimo:
        (campo: string, largo: number): Regla =>
        (valor) =>
            valor !== '' && valor.length < largo ? `${campo} debe tener al menos ${largo} caracteres.` : null,

    maximo:
        (campo: string, largo: number): Regla =>
        (valor) =>
            valor.length > largo ? `${campo} no puede superar los ${largo} caracteres.` : null,

    numerico:
        (campo: string): Regla =>
        (valor) =>
            valor !== '' && !/^\d+$/.test(valor) ? `${campo} solo admite números.` : null,
};

/**
 * Aplica las reglas de cada campo y devuelve el primer error de cada uno.
 */
export function validar<T extends Record<string, string>>(
    datos: T,
    esquema: Partial<Record<keyof T, Regla[]>>,
): Errores<T> {
    const errores: Errores<T> = {};

    for (const campo in esquema) {
        for (const regla of esquema[campo] ?? []) {
            const mensaje = regla(datos[campo] ?? '');
            if (mensaje) {
                errores[campo] = mensaje;
                break;
            }
        }
    }

    return errores;
}

export function hayErrores<T>(errores: Errores<T>): boolean {
    return Object.keys(errores).length > 0;
}
