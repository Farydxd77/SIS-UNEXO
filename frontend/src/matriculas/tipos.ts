/**
 * Contratos de la API de gestion de matriculas (/api/v1/matriculas, /api/v1/inscripciones).
 */
export type EstadoMatricula = 'reservada' | 'activa' | 'retirada' | 'finalizada' | 'anulada';

export type AccionMatricula = 'activar' | 'anular' | 'retirar' | 'reubicar';

export interface MatriculaGestion {
    id: number;
    estado: EstadoMatricula;
    estado_etiqueta: string;
    origen: 'api' | 'manual';
    origen_etiqueta: string;
    nota_final: number | null;
    resultado: 'aprobado' | 'reprobado' | null;
    resultado_etiqueta: string | null;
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

export interface GrupoAlternativo {
    id: number;
    nombre: string;
    fecha_inicio: string | null;
    cupos_disponibles: number | null;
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
