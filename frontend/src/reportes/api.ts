import { api } from '@/api/cliente';

/**
 * Contratos y llamadas de la feature "reportes" (CU09).
 */
export type TipoReporte = 'matriculas' | 'pagos' | 'grupos';

export type TipoDato = 'texto' | 'numero' | 'moneda' | 'fecha' | 'porcentaje';

export interface Opcion {
    valor: string;
    texto: string;
}

export interface OpcionesReportes {
    programas: { id: number; codigo: string; nombre: string }[];
    cohortes: { id: number; programa_id: number; nombre: string }[];
    estados_matricula: Opcion[];
    origenes_matricula: Opcion[];
    estados_pago: Opcion[];
    metodos_pago: Opcion[];
    estados_grupo: Opcion[];
}

export interface Reporte {
    titulo: string;
    generado_en: string;
    limite: number;
    columnas: { clave: string; titulo: string; tipo: TipoDato }[];
    filas: Record<string, string | number | null>[];
    resumen: { etiqueta: string; valor: number; tipo: TipoDato }[];
}

export interface FiltrosReporte {
    desde: string;
    hasta: string;
    programa_id: string;
    cohorte_id: string;
    estado: string;
    origen: string;
    tipo: string;
}

/** Solo se envian los filtros con valor. */
function parametros(filtros: FiltrosReporte): Record<string, string> {
    return Object.fromEntries(Object.entries(filtros).filter(([, valor]) => valor !== ''));
}

export const reportesApi = {
    async opciones(): Promise<OpcionesReportes> {
        const { data } = await api.get<OpcionesReportes>('/reportes/opciones');
        return data;
    },

    async generar(tipo: TipoReporte, filtros: FiltrosReporte): Promise<Reporte> {
        const { data } = await api.get<Reporte>(`/reportes/${tipo}`, { params: parametros(filtros) });
        return data;
    },

    /** Descarga el CSV con el token de la sesion (un enlace directo no lo llevaria). */
    async descargarCsv(tipo: TipoReporte, filtros: FiltrosReporte): Promise<void> {
        const respuesta = await api.get<Blob>(`/reportes/${tipo}`, {
            params: { ...parametros(filtros), formato: 'csv' },
            responseType: 'blob',
        });
        const nombre = /filename="?([^";]+)"?/.exec(String(respuesta.headers['content-disposition'] ?? ''))?.[1] ?? `reporte-${tipo}.csv`;
        const url = URL.createObjectURL(respuesta.data);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = nombre;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        URL.revokeObjectURL(url);
    },
};
