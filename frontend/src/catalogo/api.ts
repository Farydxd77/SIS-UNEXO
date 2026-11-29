import { api } from '@/api/cliente';
import type { Paginado } from '@/api/tipos';
import type {
    DatosModulo,
    DatosPrograma,
    ElementoEstructura,
    EstadoComercial,
    FiltrosCatalogo,
    Modulo,
    Programa,
    RespuestaGuardado,
} from './tipos';

function parametros(filtros: FiltrosCatalogo) {
    return {
        buscar: filtros.buscar.trim() || undefined,
        estado: filtros.estado || undefined,
        page: filtros.page,
    };
}

export const programasApi = {
    async listar(filtros: FiltrosCatalogo): Promise<Paginado<Programa>> {
        const { data } = await api.get<Paginado<Programa>>('/programas', { params: parametros(filtros) });
        return data;
    },

    async obtener(id: number): Promise<Programa> {
        const { data } = await api.get<{ data: Programa }>(`/programas/${id}`);
        return data.data;
    },

    async crear(datos: Pick<DatosPrograma, 'codigo' | 'nombre' | 'descripcion' | 'precio_contado'> & { modulos: ElementoEstructura[] }): Promise<RespuestaGuardado<Programa>> {
        const { data } = await api.post<RespuestaGuardado<Programa>>('/programas', datos);
        return data;
    },

    async actualizar(id: number, datos: DatosPrograma): Promise<RespuestaGuardado<Programa>> {
        const { data } = await api.put<RespuestaGuardado<Programa>>(`/programas/${id}`, datos);
        return data;
    },

    async guardarEstructura(id: number, modulos: ElementoEstructura[]): Promise<RespuestaGuardado<Programa>> {
        const { data } = await api.put<RespuestaGuardado<Programa>>(`/programas/${id}/modulos`, { modulos });
        return data;
    },

    async cambiarEstado(id: number, estado: EstadoComercial): Promise<RespuestaGuardado<Programa>> {
        const { data } = await api.patch<RespuestaGuardado<Programa>>(`/programas/${id}/estado`, { estado_comercial: estado });
        return data;
    },
};

export const modulosApi = {
    async listar(filtros: FiltrosCatalogo): Promise<Paginado<Modulo>> {
        const { data } = await api.get<Paginado<Modulo>>('/modulos', { params: parametros(filtros) });
        return data;
    },

    /** Todos los modulos, para elegirlos al armar un programa. */
    async opciones(): Promise<Modulo[]> {
        const { data } = await api.get<{ data: Modulo[] }>('/modulos/opciones');
        return data.data;
    },

    async obtener(id: number): Promise<Modulo> {
        const { data } = await api.get<{ data: Modulo }>(`/modulos/${id}`);
        return data.data;
    },

    async crear(datos: DatosModulo & { programa_id?: number }): Promise<RespuestaGuardado<Modulo>> {
        const { data } = await api.post<RespuestaGuardado<Modulo>>('/modulos', datos);
        return data;
    },

    async actualizar(id: number, datos: DatosModulo): Promise<RespuestaGuardado<Modulo>> {
        const { data } = await api.put<RespuestaGuardado<Modulo>>(`/modulos/${id}`, datos);
        return data;
    },

    async cambiarEstado(id: number, estado: EstadoComercial): Promise<RespuestaGuardado<Modulo>> {
        const { data } = await api.patch<RespuestaGuardado<Modulo>>(`/modulos/${id}/estado`, { estado_comercial: estado });
        return data;
    },
};
