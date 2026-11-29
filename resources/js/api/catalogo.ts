import { api } from './cliente';
import type { Catalogo } from './tipos';

export const catalogoApi = {
    async obtener(): Promise<Catalogo> {
        const { data } = await api.get<Catalogo>('/catalogo');
        return data;
    },
};
