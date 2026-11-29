import { api } from '@/api/cliente';
import type { Oferta } from './tipos';

export const ofertaApi = {
    async obtener(): Promise<Oferta> {
        const { data } = await api.get<Oferta>('/oferta');
        return data;
    },
};
