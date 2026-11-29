/**
 * Contratos de /api/v1/programas y /api/v1/modulos (gestion del catalogo).
 */
export type EstadoComercial = 'borrador' | 'abierto' | 'cerrado';

export interface Transicion {
    valor: EstadoComercial;
    etiqueta: string;
    /** Color de Bootstrap del estado destino (secondary, success, dark). */
    color: string;
}

export interface ProgramaDeModulo {
    id: number;
    codigo: string;
    nombre: string;
    estado_comercial: EstadoComercial;
    estado_etiqueta: string;
    orden: number;
}

/** Grupo abierto de un modulo (detalle del modulo). */
export interface GrupoDeModulo {
    id: number;
    version: number;
    estado_etiqueta: string;
    estado_color: string;
    /** dd/mm/aaaa */
    fecha_inicio: string | null;
    fecha_fin: string | null;
    docente: string | null;
    horario: string;
}

/** Cohorte de un programa (detalle del programa). */
export interface CohorteDePrograma {
    id: number;
    nombre: string;
    estado_etiqueta: string;
    estado_color: string;
    /** dd/mm/aaaa */
    fecha_inicio: string | null;
    grupos_count: number;
}

export interface Modulo {
    id: number;
    codigo: string;
    nombre: string;
    descripcion: string | null;
    requisitos: string | null;
    temario: string | null;
    horas: number;
    precio: number | null;
    se_oferta_por_separado: boolean;
    estado_comercial: EstadoComercial;
    estado_etiqueta: string;
    estado_color: string;
    transiciones: Transicion[];
    datos_faltantes: string[];
    /** Solo cuando viene dentro de un programa. */
    orden?: number;
    /** RN 2.8: con alumnos inscritos no se puede quitar del programa. */
    tiene_inscritos?: boolean;
    programas_count?: number;
    grupos_count?: number;
    programas?: ProgramaDeModulo[];
    grupos?: GrupoDeModulo[];
}

export interface Programa {
    id: number;
    codigo: string;
    nombre: string;
    descripcion: string | null;
    precio_contado: number | null;
    cantidad_modulos: number;
    estado_comercial: EstadoComercial;
    estado_etiqueta: string;
    estado_color: string;
    transiciones: Transicion[];
    datos_faltantes: string[];
    modulos_count?: number;
    cohortes_count?: number;
    modulos?: Modulo[];
    cohortes?: CohorteDePrograma[];
}

export interface FiltrosCatalogo {
    buscar: string;
    estado: '' | EstadoComercial;
    page: number;
}

export interface DatosPrograma extends Record<string, string> {
    codigo: string;
    nombre: string;
    descripcion: string;
    precio_contado: string;
}

export interface DatosModulo {
    codigo: string;
    nombre: string;
    descripcion: string;
    requisitos: string;
    temario: string;
    horas: string;
    precio: string;
    se_oferta_por_separado: boolean;
}

/** Modulo nuevo armado dentro del formulario del programa. */
export interface ModuloNuevo {
    codigo: string;
    nombre: string;
    horas: string;
    precio: string;
}

/** Elemento de la estructura: un modulo existente o uno nuevo. */
export type ElementoEstructura = { id: number } | ModuloNuevo;

/** Respuesta de una escritura: el recurso y el mensaje para el usuario. */
export interface RespuestaGuardado<T> {
    data: T;
    message: string;
}

export const ESTADOS: { valor: EstadoComercial; texto: string }[] = [
    { valor: 'borrador', texto: 'Borrador' },
    { valor: 'abierto', texto: 'Abierto' },
    { valor: 'cerrado', texto: 'Cerrado' },
];
