/**
 * Contratos de la API de pagos (/api/v1/pagos/...).
 */
export type TipoMetodo = 'tarjeta' | 'qr_simple' | 'transferencia';
export type Marca = 'visa' | 'mastercard' | 'amex';
export type EstadoPago = 'aprobado' | 'rechazado' | 'pendiente';
export type EstadoPlan = 'vigente' | 'completado' | 'cancelado';
export type EstadoCuota = 'pendiente' | 'pagada' | 'vencida';

export interface MetodoPago {
    id: number;
    tipo: TipoMetodo;
    tipo_etiqueta: string;
    alias: string;
    descripcion: string;
    marca: Marca | null;
    ultimos_digitos: string | null;
    titular: string | null;
    mes_vencimiento: number | null;
    anio_vencimiento: number | null;
    predeterminado: boolean;
    activo: boolean;
    creado: string | null;
}

export interface UsuarioResumen {
    id: number;
    nombre_completo: string;
    email: string;
}

export interface Pago {
    id: number;
    codigo_transaccion: string;
    concepto: string;
    monto: number;
    moneda: string;
    estado: EstadoPago;
    mensaje: string | null;
    metodo?: { id: number; tipo: TipoMetodo; descripcion: string };
    usuario?: UsuarioResumen;
    plan_pago_id: number | null;
    cuota_id: number | null;
    matricula_id: number | null;
    fecha: string | null;
}

export interface Cuota {
    id: number;
    numero: number;
    monto: number;
    fecha_vencimiento: string;
    estado: EstadoCuota;
    pagada_en: string | null;
}

export interface PlanPago {
    id: number;
    concepto: string;
    monto_total: number;
    cantidad_cuotas: number;
    frecuencia: string;
    fecha_inicio: string;
    estado: EstadoPlan;
    matricula_id: number | null;
    monto_pagado: number | null;
    cuotas_pagadas: number | null;
    usuario?: UsuarioResumen;
    cuotas: Cuota[];
    creado: string | null;
}

export interface ResumenPagos {
    moneda: string;
    total_pagado: number;
    cantidad_pagos: number;
    total_pendiente: number;
    cuotas_vencidas: number;
    planes_vigentes: number;
    proxima_cuota: {
        id: number;
        plan_pago_id: number;
        concepto: string;
        numero: number;
        cantidad_cuotas: number;
        monto: number;
        fecha_vencimiento: string;
        estado: EstadoCuota;
    } | null;
}

export interface MatriculaPorPagar {
    id: number;
    modulo: string;
    grupo: string;
    estado: string;
    precio: number;
}

export interface EstudianteParaPlan {
    id: number;
    nombre_completo: string;
    email: string;
    documento: string | null;
    matriculas: { id: number; modulo: string | null; grupo: string | null; precio: number }[];
}

export interface DatosMetodo {
    tipo: TipoMetodo;
    alias?: string;
    numero?: string;
    cvv?: string;
    titular?: string;
    mes_vencimiento?: number;
    anio_vencimiento?: number;
    predeterminado?: boolean;
}

export interface DatosPago {
    metodo_pago_id: number;
    concepto?: string;
    monto?: number;
    matricula_id?: number;
}

export interface DatosPlan {
    user_id: number;
    matricula_id?: number | null;
    concepto: string;
    monto_total: number;
    cantidad_cuotas: number;
    fecha_inicio: string;
}

export interface FiltrosTransacciones {
    estado: '' | EstadoPago;
    tipo: '' | TipoMetodo;
    buscar: string;
    desde: string;
    hasta: string;
    page: number;
}

/** Respuesta de creacion/accion: el recurso y un mensaje para el usuario. */
export interface ConMensaje<T> {
    data: T;
    message: string;
}
