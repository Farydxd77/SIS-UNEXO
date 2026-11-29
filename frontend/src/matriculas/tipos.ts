/**
 * Contratos de la API de gestion de matriculas (/api/v1/matriculas, /api/v1/inscripciones).
 */
export type EstadoMatricula = 'reservada' | 'activa' | 'retirada' | 'finalizada' | 'anulada';

export type AccionMatricula = 'activar' | 'anular' | 'retirar' | 'reubicar';

export interface MatriculaGestion {
    id: number;
    estado: EstadoMatricula;
    estado_etiqueta: string;
    estado_descripcion: string;
    estado_color: string;
    origen: 'api' | 'manual';
    origen_etiqueta: string;
    crm_lead_id: string | null;
    nota_final: number | null;
    resultado: 'aprobado' | 'reprobado' | null;
    resultado_etiqueta: string | null;
    resultado_color: string | null;
    motivo_retiro: string | null;
    creada_el: string | null;
    programa_completo: boolean;
    estudiante: {
        id: number;
        nombre_completo: string;
        documento: string | null;
        email: string;
    };
    grupo: {
        id: number;
        nombre: string;
        estado: string;
        estado_etiqueta: string;
        cohorte_id: number | null;
    };
    acciones: Record<AccionMatricula, boolean>;
}

export interface FiltrosMatriculas {
    buscar: string;
    estado: string;
    grupo_id: string;
    page: number;
}

export interface GrupoAbierto {
    id: number;
    nombre: string;
    modulo: string;
    cohorte: string | null;
    estado_etiqueta: string;
    fecha_inicio: string | null;
    horario: string;
    inscritos: number;
    cupo_maximo: number | null;
    requisitos: string | null;
}

export interface CohorteAbierta {
    id: number;
    nombre: string;
    programa: string;
    fecha_inicio: string | null;
    cantidad_grupos: number;
    /** { modulo: requisitos } (un arreglo vacio si la cohorte no tiene grupos). */
    requisitos: Record<string, string | null> | [];
    modulos: string[];
}

export interface OpcionesInscripcion {
    estados: { valor: string; texto: string }[];
    grupos: { id: number; nombre: string }[];
    grupos_abiertos: GrupoAbierto[];
    cohortes: CohorteAbierta[];
}

export interface PersonaEncontrada {
    id: number;
    nombre_completo: string;
    documento: string | null;
    email: string;
    activo: boolean;
    rol: string | null;
}

export interface PersonaPorDocumento {
    id: number;
    nombre_completo: string;
    documento: string;
    email: string;
    activo: boolean;
    es_estudiante: boolean;
}

export interface DatosInscripcion {
    documento: string;
    tipo: 'grupo' | 'cohorte';
    grupo_id: string;
    cohorte_id: string;
    acepto_requisitos: boolean;
    name: string;
    apellidos: string;
    email: string;
    telefono: string;
}

export interface ResultadoInscripcion {
    message: string;
    password_temporal: string | null;
    correo_enviado: boolean;
    estudiante: { id: number; nombre_completo: string; documento: string };
    matriculas: number[];
}

export interface RespuestaAccion {
    message: string;
}
