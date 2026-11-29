/**
 * Contratos de la API de usuarios, roles y matriz de permisos.
 */
export interface RolResumen {
    id: number;
    nombre: string;
}

export interface OpcionRol extends RolResumen {
    etiqueta: string;
}

export interface UsuarioAdmin {
    id: number;
    nombre: string;
    apellidos: string | null;
    nombre_completo: string;
    documento: string;
    email: string;
    correo_institucional: string | null;
    telefono: string | null;
    activo: boolean;
    debe_cambiar_password: boolean;
    rol_id: number | null;
    rol: RolResumen | null;
    creado: string | null;
}

export interface FiltrosUsuarios {
    buscar: string;
    rol: string;
    estado: '' | '0' | '1';
    page: number;
}

export interface DatosUsuario extends Record<string, string> {
    name: string;
    apellidos: string;
    documento: string;
    email: string;
    correo_institucional: string;
    telefono: string;
    password: string;
    password_confirmation: string;
    rol: string;
    activo: '0' | '1';
}

export interface Rol {
    id: number;
    nombre: string;
    etiqueta: string;
    descripcion: string | null;
    es_sistema: boolean;
    usuarios_count?: number;
    /** Ids de permisos (solo en la matriz). */
    permisos?: number[];
}

export interface DatosRol extends Record<string, string> {
    nombre: string;
    descripcion: string;
}

export interface Permiso {
    id: number;
    clave: string;
    nombre: string;
    recurso: string;
    descripcion: string | null;
}

export interface Matriz {
    recursos: { recurso: string; permisos: Permiso[] }[];
    roles: (Rol & { permisos: number[] })[];
}
