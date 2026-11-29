import { api } from '@/api/cliente';
import type { Oferta, ResultadoInscripcion } from './tipos';

export const ofertaApi = {
    async obtener(): Promise<Oferta> {
        const { data } = await api.get<Oferta>('/oferta');
        return data;
    },
};

/**
 * Inscripcion en linea: el estudiante paga al contado (Stripe en modo de
 * prueba, o la pasarela simulada si Stripe no esta configurado).
 */
export const inscripcionApi = {
    async pasarela(): Promise<'stripe' | 'simulada'> {
        const { data } = await api.get<{ pasarela: 'stripe' | 'simulada' }>('/inscripcion-en-linea/configuracion');
        return data.pasarela;
    },

    async iniciar(datos: { tipo: 'cohorte' | 'grupo'; id: number; metodo_pago_id?: number }): Promise<ResultadoInscripcion> {
        const { data } = await api.post<ResultadoInscripcion>('/inscripcion-en-linea', datos);
        return data;
    },

    async confirmar(sessionId: string): Promise<ResultadoInscripcion> {
        const { data } = await api.post<ResultadoInscripcion>('/inscripcion-en-linea/confirmar', { session_id: sessionId });
        return data;
    },
};
