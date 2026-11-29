/**
 * Contratos de la API de planificacion operativa (cohortes, grupos, horarios).
 */
export type EstadoCohorte = 'planificado' | 'en_convocatoria' | 'en_curso' | 'finalizado' | 'cancelado';
export type EstadoGrupo = 'planificado' | 'en_convocatoria' | 'habilitado' | 'en_curso' | 'finalizado' | 'cancelado';

export interface Transicion<E extends string = string> {
    valor: E;
    etiqueta: string;
    /** Color de Bootstrap del estado destino (secondary, info, ...). */
    color: string;
}

export interface Horario {
    dia_semana: number;
    dia?: string;
    hora_inicio: string;
    hora_fin: string;
}

export interface Grupo {
    id: number;
    nombre: string;
    version: number;
    modulo?: { id: number; codigo: string; nombre: string };
    cohorte?: { id: number; nombre: string } | null;
    cohorte_id: number | null;
    docente?: { id: number; nombre_completo: string } | null;
    docente_id: number | null;
    fecha_inicio: string | null;
    fecha_fin: string | null;
    cupo_minimo: number;
    cupo_maximo: number | null;
    inscritos?: number;
    enlace_meet: string | null;
    estado: EstadoGrupo;
    estado_etiqueta: string;
    estado_color: string;
    transiciones: Transicion<EstadoGrupo>[];
    editable: boolean;
    horarios?: Horario[];
    /** Ej: "Lun 19:00-21:00, Mie 19:00-21:00" (vacio si no tiene horarios). */
    resumen_horario?: string;
}

export interface Cohorte {
    id: number;
    nombre: string;
    programa?: { id: number; codigo: string; nombre: string };
    fecha_inicio: string | null;
    fecha_fin: string | null;
    estado: EstadoCohorte;
    estado_etiqueta: string;
    estado_color: string;
    /** Finalizada o cancelada. */
    historico: boolean;
    transiciones: Transicion<EstadoCohorte>[];
    grupos_count?: number;
    matriculas_count?: number;
    aprobadas_count?: number;
    grupos?: Grupo[];
}

export interface ResumenCohorte {
    total_inscritos: number;
    grupos_listos: number;
    total_grupos: number;
}

export interface Opcion {
    valor: string | number;
    etiqueta: string;
}

export interface OpcionesPlanificacion {
    programas: { id: number; codigo: string; nombre: string; modulos_count: number }[];
    todos_los_programas: { id: number; codigo: string; nombre: string }[];
    modulos: { id: number; codigo: string; nombre: string }[];
    todos_los_modulos: { id: number; codigo: string; nombre: string }[];
    cohortes: { id: number; nombre: string }[];
    docentes: { id: number; nombre_completo: string }[];
    todos_los_docentes: { id: number; nombre_completo: string }[];
    dias: { valor: number; etiqueta: string }[];
    estados_grupo: Opcion[];
    estados_cohorte: (Opcion & { historico: boolean })[];
}

export interface FiltrosCohortes {
    vista: '' | 'historial';
    programa: string;
    estado: string;
    page: string;
}

export interface FiltrosGrupos {
    estado: string;
    modulo: string;
    docente: string;
    desde: string;
    hasta: string;
    page: string;
}

export interface DatosCohorte extends Record<string, string> {
    programa_id: string;
    nombre: string;
    fecha_inicio: string;
    semanas_por_modulo: string;
}

/** Fila editable de horario (los selects/inputs trabajan con texto). */
export interface FilaHorario {
    clave: string;
    dia_semana: string;
    hora_inicio: string;
    hora_fin: string;
}

export interface DatosGrupo {
    modulo_id: string;
    cohorte_id: string;
    docente_id: string;
    fecha_inicio: string;
    fecha_fin: string;
    cupo_minimo: string;
    cupo_maximo: string;
    enlace_meet: string;
    horarios: FilaHorario[];
}

/** Una fila de la pantalla "Asignar docentes y Meet". */
export interface FilaAsignacion {
    docente_id: string;
    enlace_meet: string;
    horarios: FilaHorario[];
}

export interface ConMensaje<T> {
    data: T;
    mensaje: string;
}
