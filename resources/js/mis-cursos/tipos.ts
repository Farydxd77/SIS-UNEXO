/**
 * Contratos de la API de "Mis cursos", detalle de grupo y notas (/api/v1/cursos).
 */
export type Momento = 'en-progreso' | 'futuros' | 'pasados';

export type FiltroMomento = 'todos' | Momento;

export interface Curso {
    grupo: {
        id: number;
        nombre: string;
        modulo: string;
        modulo_codigo: string;
        estado: string;
        estado_etiqueta: string;
        fecha_inicio: string | null;
        fecha_fin: string | null;
        docente: string | null;
        horarios: string[];
    };
    matricula: {
        id: number;
        estado: string;
        estado_etiqueta: string;
        nota_final: number | null;
        resultado: 'aprobado' | 'reprobado' | null;
        resultado_etiqueta: string | null;
    } | null;
    categoria: string;
    momento: Momento;
    progreso: number;
}

export interface MisCursos {
    cursando: Curso[];
    impartiendo: Curso[];
}

export interface AlumnoDelGrupo {
    matricula_id: number;
    nombre_completo: string;
    documento: string | null;
    email: string;
    estado: string;
    estado_etiqueta: string;
    nota_final: number | null;
    resultado: 'aprobado' | 'reprobado' | null;
    resultado_etiqueta: string | null;
}

export interface DetalleGrupo {
    id: number;
    nombre: string;
    estado: string;
    estado_etiqueta: string;
    categoria: string;
    modulo: { nombre: string; codigo: string; horas: number; requisitos: string | null };
    docente: string | null;
    fecha_inicio: string | null;
    fecha_fin: string | null;
    cupo_maximo: number | null;
    inscritos: number;
    horarios: { dia: string; hora_inicio: string; hora_fin: string }[];
    enlace_meet: string | null;
    puede_ver_meet: boolean;
    puede_ver_alumnos: boolean;
    puede_registrar_notas: boolean;
    mi_matricula: { estado: string; estado_etiqueta: string; nota_final: number | null; resultado_etiqueta: string | null } | null;
    nota_minima: number;
    alumnos: AlumnoDelGrupo[];
}

export interface FilaPlanilla {
    id: number;
    nombre_completo: string;
    documento: string | null;
    estado: string;
    estado_etiqueta: string;
    nota_final: number | null;
    resultado_etiqueta: string | null;
    editable: boolean;
}

export interface Planilla {
    grupo: { id: number; nombre: string; estado_etiqueta: string; docente: string | null };
    es_admin: boolean;
    nota_minima: number;
    matriculas: FilaPlanilla[];
}

export interface ResultadoNotas {
    message: string;
    guardadas: number;
    finalizadas: number;
}
