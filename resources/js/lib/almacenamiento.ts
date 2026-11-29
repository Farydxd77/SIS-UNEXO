/**
 * Acceso seguro a localStorage: en modo privado o con el almacenamiento
 * bloqueado, getItem/setItem lanzan excepciones; aqui se ignoran.
 */
export function leer<T>(clave: string, porDefecto: T): T {
    try {
        const valor = localStorage.getItem(clave);
        return valor === null ? porDefecto : (JSON.parse(valor) as T);
    } catch {
        return porDefecto;
    }
}

export function guardar<T>(clave: string, valor: T): void {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
    } catch {
        /* sin almacenamiento disponible */
    }
}

export function borrar(clave: string): void {
    try {
        localStorage.removeItem(clave);
    } catch {
        /* sin almacenamiento disponible */
    }
}

export const CLAVES = {
    token: 'unexo.token',
    preferencias: 'unexo.preferencias',
} as const;
