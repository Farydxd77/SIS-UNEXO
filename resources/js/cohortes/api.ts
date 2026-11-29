import { api } from '@/api/cliente';
import type { Paginado } from '@/api/tipos';
import type {
    Cohorte,
    ConMensaje,
    DatosCohorte,
    DatosGrupo,
    EstadoCohorte,
    EstadoGrupo,
    FilaAsignacion,
    FilaHorario,
    FiltrosCohortes,
    FiltrosGrupos,
    Grupo,
    OpcionesPlanificacion,
    ResumenCohorte,
} from './tipos';

/** Quita filtros vacios para no ensuciar la query string. */
function parametros(filtros: object): Record<string, string | number> {
    return Object.fromEntries(Object.entries(filtros).filter(([, valor]) => valor !== '' && valor !== null));
}

function cuerpoHorarios(filas: FilaHorario[]) {
    return filas.map((fila) => ({
        dia_semana: fila.dia_semana === '' ? null : Number(fila.dia_semana),
        hora_inicio: fila.hora_inicio,
        hora_fin: fila.hora_fin,
    }));
}

function cuerpoGrupo(datos: DatosGrupo, incluirModulo: boolean) {
    return {
        ...(incluirModulo ? { modulo_id: datos.modulo_id ? Number(datos.modulo_id) : null } : {}),
        cohorte_id: datos.cohorte_id ? Number(datos.cohorte_id) : null,
        docente_id: datos.docente_id ? Number(datos.docente_id) : null,
        fecha_inicio: datos.fecha_inicio,
        fecha_fin: datos.fecha_fin,
        cupo_minimo: datos.cupo_minimo === '' ? null : Number(datos.cupo_minimo),
        cupo_maximo: datos.cupo_maximo === '' ? null : Number(datos.cupo_maximo),
        enlace_meet: datos.enlace_meet.trim() || null,
        horarios: cuerpoHorarios(datos.horarios),
    };
}

export type ListadoCohortes = Paginado<Cohorte> & { totales: { vigentes: number; historial: number } };

export const cohortesApi = {
    async opciones(): Promise<OpcionesPlanificacion> {
        const { data } = await api.get<OpcionesPlanificacion>('/planificacion/opciones');
        return data;
    },

    async listar(filtros: FiltrosCohortes): Promise<ListadoCohortes> {
        const { data } = await api.get<ListadoCohortes>('/cohortes', { params: parametros(filtros) });
        return data;
    },

    async obtener(id: number): Promise<{ data: Cohorte; resumen: ResumenCohorte }> {
        const { data } = await api.get<{ data: Cohorte; resumen: ResumenCohorte }>(`/cohortes/${id}`);
        return data;
    },

    async crear(datos: DatosCohorte): Promise<ConMensaje<Cohorte>> {
        const { data } = await api.post<ConMensaje<Cohorte>>('/cohortes', {
            programa_id: datos.programa_id ? Number(datos.programa_id) : null,
            nombre: datos.nombre.trim(),
            fecha_inicio: datos.fecha_inicio,
            semanas_por_modulo: datos.semanas_por_modulo === '' ? null : Number(datos.semanas_por_modulo),
        });
        return data;
    },

    async renombrar(id: number, nombre: string): Promise<ConMensaje<Cohorte>> {
        const { data } = await api.put<ConMensaje<Cohorte>>(`/cohortes/${id}`, { nombre: nombre.trim() });
        return data;
    },

    async eliminar(id: number): Promise<{ mensaje: string }> {
        const { data } = await api.delete<{ mensaje: string }>(`/cohortes/${id}`);
        return data;
    },

    async cambiarEstado(id: number, estado: EstadoCohorte): Promise<ConMensaje<Cohorte>> {
        const { data } = await api.patch<ConMensaje<Cohorte>>(`/cohortes/${id}/estado`, { estado });
        return data;
    },

    async asignacion(id: number): Promise<{ cohorte: Cohorte; grupos: Grupo[] }> {
        const { data } = await api.get<{ cohorte: Cohorte; grupos: Grupo[] }>(`/cohortes/${id}/asignacion`);
        return data;
    },

    async guardarAsignacion(id: number, filas: Record<number, FilaAsignacion>, abrirConvocatoria: boolean): Promise<{ mensaje: string; abiertos: number }> {
        const grupos = Object.fromEntries(
            Object.entries(filas).map(([grupoId, fila]) => [
                grupoId,
                {
                    docente_id: fila.docente_id ? Number(fila.docente_id) : null,
                    enlace_meet: fila.enlace_meet.trim() || null,
                    horarios: cuerpoHorarios(fila.horarios),
                },
            ]),
        );
        const { data } = await api.put<{ mensaje: string; abiertos: number }>(`/cohortes/${id}/asignacion`, {
            grupos,
            abrir_convocatoria: abrirConvocatoria,
        });
        return data;
    },
};

export const gruposApi = {
    async listar(filtros: FiltrosGrupos): Promise<Paginado<Grupo>> {
        const { data } = await api.get<Paginado<Grupo>>('/grupos', { params: parametros(filtros) });
        return data;
    },

    async obtener(id: number): Promise<Grupo> {
        const { data } = await api.get<{ data: Grupo }>(`/grupos/${id}/edicion`);
        return data.data;
    },

    async crear(datos: DatosGrupo): Promise<ConMensaje<Grupo>> {
        const { data } = await api.post<ConMensaje<Grupo>>('/grupos', cuerpoGrupo(datos, true));
        return data;
    },

    async actualizar(id: number, datos: DatosGrupo): Promise<ConMensaje<Grupo>> {
        const { data } = await api.put<ConMensaje<Grupo>>(`/grupos/${id}`, cuerpoGrupo(datos, false));
        return data;
    },

    async cambiarEstado(id: number, estado: EstadoGrupo): Promise<ConMensaje<Grupo>> {
        const { data } = await api.patch<ConMensaje<Grupo>>(`/grupos/${id}/estado`, { estado });
        return data;
    },

    async eliminar(id: number): Promise<{ mensaje: string }> {
        const { data } = await api.delete<{ mensaje: string }>(`/grupos/${id}`);
        return data;
    },
};
