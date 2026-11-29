import { isAxiosError } from 'axios';

/**
 * Traduce un error de la API a algo que el usuario entienda.
 * Laravel responde 422 con { message, errors: { campo: [mensajes] } }.
 */
export function erroresDeCampo(error: unknown): Record<string, string> {
    if (isAxiosError(error) && error.response?.status === 422) {
        const errores = (error.response.data?.errors ?? {}) as Record<string, string[]>;

        return Object.fromEntries(Object.entries(errores).map(([campo, mensajes]) => [campo, mensajes[0]]));
    }

    return {};
}

export function mensajeDeError(error: unknown): string {
    if (isAxiosError(error)) {
        if (!error.response) {
            return 'No se pudo conectar con el servidor. Revisa tu conexión.';
        }

        switch (error.response.status) {
            case 401:
                return 'Tu sesión expiró. Vuelve a iniciar sesión.';
            case 403:
                return 'No tienes permiso para realizar esta acción.';
            case 404:
                return 'No encontramos lo que buscabas.';
            case 422:
                return 'Revisa los datos marcados en el formulario.';
            case 429:
                return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
        }

        return (error.response.data?.message as string | undefined) ?? 'Ocurrió un error inesperado.';
    }

    return 'Ocurrió un error inesperado.';
}
