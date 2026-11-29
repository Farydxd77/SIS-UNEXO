import { api } from '@/api/cliente';
import type { Usuario } from '@/api/tipos';

/**
 * Contratos y llamadas de la feature "cuenta".
 */
export interface Cuenta extends Usuario {
    documento: string | null;
    correo_institucional: string | null;
    creado: string | null;
}

export interface CambioPassword {
    password_actual: string;
    password: string;
    password_confirmation: string;
}

export interface Restablecimiento {
    token: string;
    email: string;
    password: string;
    password_confirmation: string;
}

export const cuentaApi = {
    async ver(): Promise<Cuenta> {
        const { data } = await api.get<{ data: Cuenta }>('/cuenta');
        return data.data;
    },

    async actualizarTelefono(telefono: string): Promise<Cuenta> {
        const { data } = await api.put<{ data: Cuenta }>('/cuenta', { telefono });
        return data.data;
    },

    async cambiarPassword(datos: CambioPassword): Promise<string> {
        const { data } = await api.put<{ message: string }>('/cuenta/password', datos);
        return data.message;
    },

    /** Publica: POST /api/v1/auth/password/olvidada */
    async solicitarEnlace(email: string): Promise<string> {
        const { data } = await api.post<{ message: string }>('/auth/password/olvidada', { email });
        return data.message;
    },

    /** Publica: POST /api/v1/auth/password/restablecer */
    async restablecer(datos: Restablecimiento): Promise<string> {
        const { data } = await api.post<{ message: string }>('/auth/password/restablecer', datos);
        return data.message;
    },
};

/** Reglas de contraseña nueva (mismas que el servidor: minimo 8 caracteres y confirmada). */
export function erroresPasswordNueva(password: string, confirmacion: string): { password?: string; password_confirmation?: string } {
    const errores: { password?: string; password_confirmation?: string } = {};

    if (password === '') {
        errores.password = 'La nueva contraseña es obligatoria.';
    } else if (password.length < 8) {
        errores.password = 'La nueva contraseña debe tener al menos 8 caracteres.';
    } else if (password.length > 255) {
        errores.password = 'La nueva contraseña no puede superar los 255 caracteres.';
    }

    if (confirmacion === '') {
        errores.password_confirmation = 'Repite la nueva contraseña.';
    } else if (password !== confirmacion) {
        errores.password_confirmation = 'Las contraseñas no coinciden.';
    }

    return errores;
}
