import { isAxiosError } from 'axios';
import { api } from '@/api/cliente';
import type { Paginado } from '@/api/tipos';
import { mensajeDeError } from '@/lib/errores';
import type {
    DatosInscripcion,
    FiltrosMatriculas,
    MatriculaGestion,
    OpcionesInscripcion,
    PersonaEncontrada,
    PersonaPorDocumento,
    RespuestaAccion,
    ResultadoInscripcion,
} from './tipos';

/** Quita los filtros vacios para no ensuciar la URL. */
function limpiar(filtros: FiltrosMatriculas): Record<string, string | number> {
    return Object.fromEntries(Object.entries(filtros).filter(([, valor]) => valor !== '' && valor !== null));
}

export const matriculasApi = {
    async listar(filtros: FiltrosMatriculas): Promise<Paginado<MatriculaGestion>> {
        const { data } = await api.get<Paginado<MatriculaGestion>>('/matriculas', { params: limpiar(filtros) });
        return data;
    },

    async opciones(): Promise<OpcionesInscripcion> {
        const { data } = await api.get<OpcionesInscripcion>('/matriculas/opciones');
        return data;
    },

    async buscarPersonas(buscar: string): Promise<PersonaEncontrada[]> {
        const { data } = await api.get<{ data: PersonaEncontrada[] }>('/matriculas/estudiantes', { params: { buscar } });
        return data.data;
    },

    /** La persona con ese documento exacto, o null si hay que registrarla. */
    async personaPorDocumento(documento: string): Promise<PersonaPorDocumento | null> {
        const { data } = await api.get<{ data: PersonaPorDocumento | null }>('/matriculas/persona', { params: { documento } });
        return data.data;
    },

    async inscribir(datos: DatosInscripcion, esPersonaNueva: boolean): Promise<ResultadoInscripcion> {
        const cuerpo: Record<string, unknown> = {
            documento: datos.documento.trim(),
            tipo: datos.tipo,
            grupo_id: datos.tipo === 'grupo' ? Number(datos.grupo_id) || null : null,
            cohorte_id: datos.tipo === 'cohorte' ? Number(datos.cohorte_id) || null : null,
            acepto_requisitos: datos.acepto_requisitos,
        };
        if (esPersonaNueva) {
            Object.assign(cuerpo, { name: datos.name, apellidos: datos.apellidos, email: datos.email, telefono: datos.telefono });
        }

        const { data } = await api.post<ResultadoInscripcion>('/inscripciones', cuerpo);
        return data;
    },

    async activar(id: number): Promise<RespuestaAccion> {
        const { data } = await api.patch<RespuestaAccion>(`/matriculas/${id}/activar`);
        return data;
    },

    async anular(id: number): Promise<RespuestaAccion> {
        const { data } = await api.patch<RespuestaAccion>(`/matriculas/${id}/anular`);
        return data;
    },

    async retirar(id: number, motivo_retiro: string): Promise<RespuestaAccion> {
        const { data } = await api.patch<RespuestaAccion>(`/matriculas/${id}/retirar`, { motivo_retiro });
        return data;
    },

    async reubicar(id: number, grupo_id: number): Promise<RespuestaAccion> {
        const { data } = await api.post<RespuestaAccion>(`/matriculas/${id}/reubicar`, { grupo_id });
        return data;
    },
};

/**
 * Las reglas de negocio rotas (cupo lleno, transicion invalida...) llegan
 * como 422 con solo { message }: ese mensaje ya esta en español y es util.
 */
export function mensajeDelServidor(error: unknown): string {
    if (isAxiosError(error) && error.response?.status === 422 && !error.response.data?.errors) {
        return (error.response.data?.message as string | undefined) ?? mensajeDeError(error);
    }

    return mensajeDeError(error);
}
