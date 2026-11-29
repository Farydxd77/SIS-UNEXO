import { api } from '@/api/cliente';
import type { Paginado } from '@/api/tipos';

/**
 * Contratos y llamadas de la feature "bitacora" (GET /api/v1/bitacora...).
 */
export type EventoBitacora = 'login_exitoso' | 'login_fallido' | 'logout' | 'acceso' | 'acceso_denegado';

export const EVENTOS: { valor: EventoBitacora; texto: string }[] = [
    { valor: 'login_exitoso', texto: 'Inicio de sesión' },
    { valor: 'login_fallido', texto: 'Intento fallido' },
    { valor: 'logout', texto: 'Cierre de sesión' },
    { valor: 'acceso', texto: 'Acceso' },
    { valor: 'acceso_denegado', texto: 'Acceso denegado' },
];

export interface RegistroBitacora {
    id: number;
    evento: EventoBitacora;
    usuario: string | null;
    email: string | null;
    ip: string | null;
    user_agent: string | null;
    metodo: string | null;
    recurso: string | null;
    codigo_estado: number | null;
    fecha: string | null;
}

export interface ResumenBitacora {
    periodo_dias: number;
    logins_exitosos: number;
    logins_fallidos: number;
    accesos: number;
    accesos_denegados: number;
    recursos_mas_accedidos: { recurso: string; total: number }[];
    ips_con_mas_fallos: { ip: string; total: number }[];
    paginas_mas_visitadas: { ruta: string; total: number; ultima_visita: string | null }[];
}

export interface FiltrosBitacora extends Record<string, string> {
    evento: string;
    buscar: string;
    desde: string;
    hasta: string;
}

export const bitacoraApi = {
    async listar(filtros: FiltrosBitacora, pagina: number): Promise<Paginado<RegistroBitacora>> {
        const params = Object.fromEntries(Object.entries({ ...filtros, page: String(pagina) }).filter(([, valor]) => valor !== ''));
        const { data } = await api.get<Paginado<RegistroBitacora>>('/bitacora', { params });
        return data;
    },

    async resumen(): Promise<ResumenBitacora> {
        const { data } = await api.get<ResumenBitacora>('/bitacora/resumen');
        return data;
    },
};
