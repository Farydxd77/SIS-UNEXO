import { api } from '@/api/cliente';

/**
 * Contratos y llamadas de la feature "inicio": pagina principal publica,
 * area personal (segun el rol) y panel general del administrador.
 * Las fechas y etiquetas llegan ya formateadas, como en las vistas Blade.
 */

/** Estado de un enum con su color de Bootstrap (text-bg-{color}). */
export interface EstadoVisible {
    etiqueta: string;
    color: string;
}

export interface PaginaPrincipal {
    programas: {
        id: number;
        codigo: string;
        nombre: string;
        descripcion: string;
        modulos_count: number;
        precio: string;
    }[];
    proximas_cohortes: {
        id: number;
        nombre: string;
        programa: string;
        fecha_inicio: string | null;
        estado: EstadoVisible;
    }[];
}

export interface GrupoDocente {
    id: number;
    nombre: string;
    estado: EstadoVisible;
    en_curso: boolean;
    modulo: string;
    horas: number;
    cohorte: string | null;
    fechas: string;
    horario: string;
    inscritos: string;
    enlace_meet: string | null;
    admite_notas: boolean;
}

export interface AreaDocente {
    vista: 'docente';
    por_calificar: { id: number; nombre: string; pendientes: number }[];
    grupos_actuales: GrupoDocente[];
    grupos_anteriores: GrupoDocente[];
}

export interface GrupoDeCohorte {
    id: number;
    modulo: string;
    fechas: string;
    horario: string;
    paso: 'paso-aprobado' | 'paso-reprobado' | 'paso-actual' | 'paso-pendiente';
    vigente: boolean;
    inscrito: boolean;
    nota_final: string | null;
    resultado: EstadoVisible | null;
    estado: EstadoVisible | null;
    enlace_meet: string | null;
}

export interface CohorteEstudiante {
    id: number;
    programa: string;
    nombre: string;
    fecha_inicio: string | null;
    estado: EstadoVisible;
    aprobados: number;
    total: number;
    porcentaje: number;
    grupos: GrupoDeCohorte[];
}

export interface AreaEstudiante {
    vista: 'estudiante';
    total_matriculas: number;
    aprobadas: number;
    en_curso_total: number;
    en_curso: {
        grupo_id: number;
        modulo_id: number;
        categoria: string;
        nombre: string;
        docente: string | null;
        progreso: number;
        enlace_meet: string | null;
    }[];
    proximas_clases_total: number;
    linea_tiempo: { dia: string; sesiones: { hora: string; modulo: string; enlace_meet: string | null }[] }[];
    cohortes_actuales: CohorteEstudiante[];
    cohortes_anteriores: CohorteEstudiante[];
    modulos_sueltos: {
        id: number;
        modulo_id: number;
        nombre: string;
        codigo: string;
        version: number;
        fechas: string;
        nota_final: string | null;
        resultado: EstadoVisible | null;
        estado: EstadoVisible;
    }[];
    calificaciones: { id: number; grupo: string; nota_final: string | null; resultado: EstadoVisible | null; finalizado: string | null }[];
    calendario: { mes: string; huecos: number; dias_en_mes: number; hoy: number; dias_con_clase: number[] };
}

export type AreaPersonal = AreaDocente | AreaEstudiante | { vista: 'sin-rol' };

export interface PanelGeneral {
    hoy: string;
    usuario: string;
    pendientes: {
        programas_en_borrador: { id: number; nombre: string; faltan: number }[];
        programas_sin_cohorte: { id: number; nombre: string }[];
        cohortes_por_completar: { id: number; nombre: string; grupos_por_completar: number }[];
    };
    cifras: {
        usuarios: number;
        docentes: number;
        estudiantes: number;
        programas: number;
        programas_abiertos: number;
        modulos: number;
        modulos_abiertos: number;
        cohortes: number;
        matriculas_vigentes: number;
    };
    grupos_por_estado: (EstadoVisible & { total: number })[];
    grupos_en_convocatoria: {
        id: number;
        nombre: string;
        docente: string | null;
        fechas: string;
        cupo: string;
        alcanzo_cupo_minimo: boolean;
        listo_para_habilitar: boolean;
        faltantes: string;
    }[];
    cohortes_vigentes: { id: number; nombre: string; programa: string; fecha_inicio: string | null; grupos: number; estado: EstadoVisible }[];
    ultimas_matriculas: { id: number; iniciales: string; estudiante: string; modulo: string; hace: string | null; origen: string }[];
}

export const inicioApi = {
    /** Publica: GET /api/v1/publico/inicio */
    async paginaPrincipal(): Promise<PaginaPrincipal> {
        const { data } = await api.get<PaginaPrincipal>('/publico/inicio');
        return data;
    },

    /** GET /api/v1/area-personal */
    async areaPersonal(): Promise<AreaPersonal> {
        const { data } = await api.get<AreaPersonal>('/area-personal');
        return data;
    },

    /** GET /api/v1/panel-general (permiso analitica.ver) */
    async panelGeneral(): Promise<PanelGeneral> {
        const { data } = await api.get<PanelGeneral>('/panel-general');
        return data;
    },
};
