import { api } from '@/api/cliente';
import type { Paginado } from '@/api/tipos';
import type {
    ConMensaje,
    DatosMetodo,
    DatosPago,
    DatosPlan,
    EstadoPago,
    EstadoPlan,
    EstudianteParaPlan,
    FiltrosTransacciones,
    MatriculaPorPagar,
    MetodoPago,
    Pago,
    PlanPago,
    ResumenPagos,
} from './tipos';

/** Lo que ve y hace el estudiante con SUS pagos. */
export const misPagosApi = {
    async metodos(): Promise<MetodoPago[]> {
        const { data } = await api.get<{ data: MetodoPago[] }>('/pagos/metodos');
        return data.data;
    },

    async registrarMetodo(datos: DatosMetodo): Promise<ConMensaje<MetodoPago>> {
        const { data } = await api.post<ConMensaje<MetodoPago>>('/pagos/metodos', datos);
        return data;
    },

    async marcarPredeterminado(id: number): Promise<ConMensaje<MetodoPago>> {
        const { data } = await api.patch<ConMensaje<MetodoPago>>(`/pagos/metodos/${id}/predeterminado`);
        return data;
    },

    async eliminarMetodo(id: number): Promise<void> {
        await api.delete(`/pagos/metodos/${id}`);
    },

    async historial(page: number, estado: '' | EstadoPago = ''): Promise<Paginado<Pago>> {
        const { data } = await api.get<Paginado<Pago>>('/pagos/mis-pagos', { params: { page, estado: estado || undefined } });
        return data;
    },

    async pagar(datos: DatosPago): Promise<ConMensaje<Pago>> {
        const { data } = await api.post<ConMensaje<Pago>>('/pagos', datos);
        return data;
    },

    async resumen(): Promise<ResumenPagos> {
        const { data } = await api.get<ResumenPagos>('/pagos/resumen');
        return data;
    },

    async matriculasPorPagar(): Promise<MatriculaPorPagar[]> {
        const { data } = await api.get<{ data: MatriculaPorPagar[] }>('/pagos/matriculas-por-pagar');
        return data.data;
    },

    async planes(): Promise<PlanPago[]> {
        const { data } = await api.get<{ data: PlanPago[] }>('/pagos/mis-planes');
        return data.data;
    },

    async pagarCuota(cuotaId: number, metodoPagoId: number): Promise<ConMensaje<Pago>> {
        const { data } = await api.post<ConMensaje<Pago>>(`/pagos/cuotas/${cuotaId}/pagar`, { metodo_pago_id: metodoPagoId });
        return data;
    },
};

/** Administracion de pagos (permiso pagos.gestionar). */
export const administrarPagosApi = {
    async transacciones(filtros: FiltrosTransacciones): Promise<Paginado<Pago>> {
        const { data } = await api.get<Paginado<Pago>>('/pagos/transacciones', {
            params: {
                estado: filtros.estado || undefined,
                tipo: filtros.tipo || undefined,
                buscar: filtros.buscar.trim() || undefined,
                desde: filtros.desde || undefined,
                hasta: filtros.hasta || undefined,
                page: filtros.page,
            },
        });
        return data;
    },

    async planes(page: number, estado: '' | EstadoPlan = '', userId?: number): Promise<Paginado<PlanPago>> {
        const { data } = await api.get<Paginado<PlanPago>>('/pagos/planes', {
            params: { page, estado: estado || undefined, user_id: userId },
        });
        return data;
    },

    async crearPlan(datos: DatosPlan): Promise<ConMensaje<PlanPago>> {
        const { data } = await api.post<ConMensaje<PlanPago>>('/pagos/planes', datos);
        return data;
    },

    async cancelarPlan(id: number): Promise<ConMensaje<PlanPago>> {
        const { data } = await api.patch<ConMensaje<PlanPago>>(`/pagos/planes/${id}/cancelar`);
        return data;
    },

    async buscarEstudiantes(buscar: string): Promise<EstudianteParaPlan[]> {
        const { data } = await api.get<{ data: EstudianteParaPlan[] }>('/pagos/estudiantes', { params: { buscar: buscar.trim() || undefined } });
        return data.data;
    },
};
