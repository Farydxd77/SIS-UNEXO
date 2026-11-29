/**
 * Contratos de la API de "Mis cursos", detalle de grupo y notas (/api/v1/cursos).
 */
import type { AccionMatricula } from '@/matriculas/tipos';

export type Momento = 'en-progreso' | 'futuros' | 'pasados';

export type FiltroMomento = 'todos' | Momento;

export interface Curso {
    grupo: {
        id: number;
        modulo_id: number;
        nombre: string;
        modulo: string;
        modulo_codigo: string;
        estado: string;
        estado_etiqueta: string;
        fecha_inicio: string | null;
        fecha_fin: string | null;
        docente: string | null;
        horarios: string[];
        enlace_meet: string | null;
    };
    matricula: {
        id: number;
        estado: string;
        estado_etiqueta: string;
        vigente: boolean;
        nota_final: number | null;
        resultado: 'aprobado' | 'reprobado' | null;
        resultado_etiqueta: string | null;
        resultado_color: string | null;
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
    origen_etiqueta: string;
    motivo_retiro: string | null;
    estado: string;
    estado_etiqueta: string;
    estado_color: string;
    nota_final: number | null;
    resultado: 'aprobado' | 'reprobado' | null;
    resultado_etiqueta: string | null;
    resultado_color: string | null;
    acciones: Record<AccionMatricula, boolean>;
}

export interface TransicionGrupo {
    valor: string;
    etiqueta: string;
    color: string;
}

export interface AdministracionGrupo {
    admite_inscripciones: boolean;
    transiciones: TransicionGrupo[];
    faltantes_para_habilitar: string[];
    puede_eliminarse: boolean;
    alternativas: { id: number; nombre: string }[];
}

export interface DetalleGrupo {
    id: number;
    nombre: string;
    estado: string;
    estado_etiqueta: string;
    estado_color: string;
    cohorte: string | null;
    modulo: { nombre: string; codigo: string; horas: number; requisitos: string | null; temario: string | null };
    docente: string | null;
    fecha_inicio: string | null;
    fecha_fin: string | null;
    cupo_maximo: number | null;
    indicador_cupo: string;
    alcanzo_cupo_minimo: boolean;
    horarios: { dia: string; hora_inicio: string; hora_fin: string }[];
    enlace_meet: string | null;
    puede_ver_meet: boolean;
    puede_ver_alumnos: boolean;
    puede_registrar_notas: boolean;
    es_admin: boolean;
    admin: AdministracionGrupo | null;
    alumnos: AlumnoDelGrupo[];
}

export interface FilaPlanilla {
    id: number;
    nombre_completo: string;
    documento: string | null;
    estado: string;
    estado_etiqueta: string;
    estado_color: string;
    nota_final: number | null;
    resultado_etiqueta: string | null;
    resultado_color: string | null;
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
