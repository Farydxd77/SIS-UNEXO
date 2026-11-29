import { api } from './cliente';
import type { RespuestaLogin, Usuario } from './tipos';

export interface Credenciales {
    email: string;
    password: string;
    /** Guarda el token en localStorage (si no, en sessionStorage). */
    recordarme?: boolean;
}

export const authApi = {
    async login(credenciales: Credenciales): Promise<RespuestaLogin> {
        const { data } = await api.post<RespuestaLogin>('/auth/login', { email: credenciales.email, password: credenciales.password, dispositivo: 'spa' });
        return data;
    },

    async yo(): Promise<Usuario> {
        const { data } = await api.get<{ data: Usuario }>('/auth/yo');
        return data.data;
    },

    async logout(): Promise<void> {
        await api.post('/auth/logout');
    },
};
