/**
 * Contrato de la API de la oferta academica (/api/v1/oferta): solo lo abierto.
 */
export interface ProgramaOferta {
    id: number;
    codigo: string;
    nombre: string;
    descripcion: string | null;
    precio_contado: number;
    horas: number;
    modulos: { nombre: string; horas: number }[];
    proxima_cohorte: string | null;
}

export interface ModuloOferta {
    id: number;
    codigo: string;
    nombre: string;
    horas: number;
    requisitos: string | null;
    precio: number;
    grupos: { id: number; fecha_inicio: string | null; horario: string }[];
}

export interface Oferta {
    programas: ProgramaOferta[];
    modulos: ModuloOferta[];
}
