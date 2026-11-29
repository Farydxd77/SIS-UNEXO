import { api } from '@/api/cliente';

/**
 * Contratos y llamadas de la feature "analitica".
 */
export interface ConteoPorEstado {
    estado: string;
    etiqueta: string;
    total: number;
}

export interface ResumenAnalitica {
    kpis: {
        usuarios_activos: number;
        matriculas_vigentes: number;
        programas_abiertos: number;
        grupos_en_marcha: number;
        visitas_totales: number;
    };
    negocio: {
        matriculas_por_estado: ConteoPorEstado[];
        matriculas_por_mes: { mes: string; total: number }[];
        inscritos_por_programa: { programa: string; codigo: string; total: number }[];
        grupos_por_estado: ConteoPorEstado[];
        ocupacion_cupos: { grupos: number; inscritos: number; cupo_total: number; porcentaje: number };
        usuarios_por_rol: { rol: string; total: number }[];
    };
    accesos: {
        periodo_dias: number;
        por_dia: { fecha: string; logins_exitosos: number; logins_fallidos: number; accesos: number; accesos_denegados: number }[];
        paginas_mas_visitadas: { ruta: string; total: number; ultima_visita: string | null }[];
        recursos_mas_accedidos: { recurso: string; total: number }[];
    };
}

/** GET /api/v1/pagos/estadisticas (feature pagos). */
export interface EstadisticasPagos {
    moneda: string;
    meses: number;
    total_recaudado: number;
    aprobados: number;
    rechazados: number;
    tasa_aprobacion: number;
    ingresos_por_mes: { mes: string; total: number; cantidad: number }[];
    por_metodo: { tipo: string; etiqueta: string; cantidad: number; total: number }[];
    planes: { vigentes: number; completados: number; cancelados: number };
    monto_pendiente_cuotas: number;
    cuotas_vencidas: number;
}

export const analiticaApi = {
    async resumen(): Promise<ResumenAnalitica> {
        const { data } = await api.get<ResumenAnalitica>('/analitica/resumen');
        return data;
    },

    /** Si la API de pagos no responde 200 devuelve null y la seccion se oculta. */
    async estadisticasPagos(): Promise<EstadisticasPagos | null> {
        try {
            const respuesta = await api.get<EstadisticasPagos>('/pagos/estadisticas', { params: { meses: 12 } });
            return respuesta.status === 200 && Array.isArray(respuesta.data?.ingresos_por_mes) ? respuesta.data : null;
        } catch {
            return null;
        }
    },
};
