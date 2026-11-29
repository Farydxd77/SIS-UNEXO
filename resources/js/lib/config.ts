/**
 * Configuracion que inyecta Laravel en resources/views/spa.blade.php.
 * Permite desplegar en la raiz o en un subdirectorio (tecnoweb.org.bo/...).
 */
const inyectada = window.__UNEXO__;

export const config = {
    nombreApp: inyectada?.nombreApp ?? 'UNEXO',
    rutaBase: inyectada?.rutaBase ?? '/app',
    urlApi: inyectada?.urlApi ?? '/api/v1',
} as const;
