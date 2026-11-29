/**
 * Contratos de datos que devuelve la API REST (/api/v1).
 */
export type NombreRol = 'administrador' | 'docente' | 'estudiante';

export interface Usuario {
    id: number;
    nombre: string;
    apellidos: string | null;
    nombre_completo: string;
    email: string;
    telefono: string | null;
    debe_cambiar_password: boolean;
    /** Rol 1 ---- 0..* User: cada usuario tiene un solo rol. */
    rol: NombreRol | null;
    /** Claves recurso.accion de la matriz RBAC, p. ej. "usuarios.gestionar". */
    permisos: string[];
}

export interface SubpaginaMenu {
    texto: string;
    ruta: string;
}

export interface ItemMenu {
    texto: string;
    ruta: string;
    /** Clase de Bootstrap Icons, p. ej. "bi-people". */
    icono: string | null;
    seccion: 'principal' | 'administracion' | string;
    /** Subpaginas del area (se muestran como pestanas). */
    hijos: SubpaginaMenu[];
}

/** Respuesta paginada estandar de Laravel (Resource::collection($paginator)). */
export interface Paginado<T> {
    data: T[];
    meta: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        from: number | null;
        to: number | null;
    };
}

export interface RespuestaLogin {
    token: string;
    usuario: Usuario;
}

export interface HorarioCatalogo {
    dia_semana: number;
    dia: string;
    hora_inicio: string;
    hora_fin: string;
}

export interface GrupoCatalogo {
    id: number;
    nombre: string;
    modulo_codigo: string;
    estado: string;
    fecha_inicio: string | null;
    fecha_fin: string | null;
    cupo_maximo: number;
    cupos_disponibles: number;
    admite_inscripciones: boolean;
    horarios: HorarioCatalogo[];
}

export interface CohorteCatalogo {
    id: number;
    nombre: string;
    estado: string;
    fecha_inicio: string | null;
    fecha_fin: string | null;
    admite_inscripciones: boolean;
    grupos: GrupoCatalogo[];
}

export interface ModuloDePrograma {
    orden: number;
    id: number;
    codigo: string;
    nombre: string;
    horas: number;
    requisitos: string | null;
}

export interface ProgramaCatalogo {
    id: number;
    codigo: string;
    nombre: string;
    descripcion: string | null;
    precio_contado: number;
    cantidad_modulos: number;
    modulos: ModuloDePrograma[];
    cohortes: CohorteCatalogo[];
}

export interface ModuloCatalogo {
    id: number;
    codigo: string;
    nombre: string;
    descripcion: string | null;
    requisitos: string | null;
    horas: number;
    precio: number;
    grupos: GrupoCatalogo[];
}

export interface Catalogo {
    programas: ProgramaCatalogo[];
    modulos_sueltos: ModuloCatalogo[];
}
