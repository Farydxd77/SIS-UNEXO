import { isAxiosError } from 'axios';
import { mensajeDeError } from '@/lib/errores';

/**
 * Como mensajeDeError, pero un 422 de regla de negocio ("No se puede eliminar...")
 * muestra el texto del servidor, igual que back()->with('error', ...) en Blade.
 */
export function mensajeDeRegla(error: unknown): string {
    if (isAxiosError(error) && error.response?.status === 422 && typeof error.response.data?.message === 'string') {
        return error.response.data.message;
    }

    return mensajeDeError(error);
}
