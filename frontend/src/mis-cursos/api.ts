import { isAxiosError } from 'axios';
import { api } from '@/api/cliente';
import { mensajeDeError } from '@/lib/errores';
import type { DetalleGrupo, FiltroMomento, MisCursos, Planilla, ResultadoNotas } from './tipos';

export const cursosApi = {
    async misCursos(filtro: FiltroMomento, buscar: string): Promise<MisCursos> {
        const params: Record<string, string> = {};
        if (filtro !== 'todos') {
            params.filtro = filtro;
        }
        if (buscar.trim() !== '') {
            params.buscar = buscar.trim();
        }

        const { data } = await api.get<MisCursos>('/cursos', { params });
        return data;
    },

    async grupo(id: string): Promise<DetalleGrupo> {
        const { data } = await api.get<{ data: DetalleGrupo }>(`/cursos/${id}`);
        return data.data;
    },

    async planilla(id: string): Promise<Planilla> {
        const { data } = await api.get<{ data: Planilla }>(`/cursos/${id}/notas`);
        return data.data;
    },

    /** notas: { matricula_id: nota | null } (null = todavia sin cargar). */
    async guardarNotas(id: string, notas: Record<number, number | null>): Promise<ResultadoNotas> {
        const { data } = await api.put<ResultadoNotas>(`/cursos/${id}/notas`, { notas });
        return data;
    },
};

/** Las reglas de negocio llegan como 422 con solo { message } ya en español. */
export function mensajeDelServidor(error: unknown): string {
    if (isAxiosError(error) && error.response?.status === 422 && !error.response.data?.errors) {
        return (error.response.data?.message as string | undefined) ?? mensajeDeError(error);
    }

    return mensajeDeError(error);
}
