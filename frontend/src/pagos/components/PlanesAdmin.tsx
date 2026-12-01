import { useState } from 'react';
import { Alerta, Boton, Cargando, Insignia, Modal, Paginacion, Tabla } from '@/components';
import { mensajeDeError } from '@/lib/errores';
import { formatearFecha, formatearMoneda } from '@/lib/formato';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { administrarPagosApi } from '../api';
import { estadoPlan } from '../tarjetas';
import type { EstadoPlan, PlanPago, UsuarioResumen } from '../tipos';
import { CuotasDelPlan } from './CuotasDelPlan';
import { ModalCrearPlan } from './ModalCrearPlan';

type Aviso = { tipo: 'exito' | 'peligro'; texto: string; clave: number };

export function PlanesAdmin() {
    const [pagina, setPagina] = useState(1);
    const [estado, setEstado] = useState<'' | EstadoPlan>('');
    const [usuario, setUsuario] = useState<UsuarioResumen | null>(null);
    const { datos, cargando, error, recargar } = useConsulta('pagos.planes', 
        () => administrarPagosApi.planes(pagina, estado, usuario?.id),
        [pagina, estado, usuario?.id],
    );
    const [creando, setCreando] = useState(false);
    const [viendo, setViendo] = useState<PlanPago | null>(null);
    const [cancelando, setCancelando] = useState<number | null>(null);
    const [aviso, setAviso] = useState<Aviso | null>(null);

    const avisar = (tipo: Aviso['tipo'], texto: string) => setAviso({ tipo, texto, clave: Date.now() });

    const cancelar = async (plan: PlanPago) => {
        const pregunta = `¿Cancelar el plan "${plan.concepto}" de ${plan.usuario?.nombre_completo ?? 'este estudiante'}? Las cuotas pendientes ya no se podrán pagar. Los pagos realizados se conservan.`;
        if (!window.confirm(pregunta)) {
            return;
        }
        setCancelando(plan.id);
        try {
            const respuesta = await administrarPagosApi.cancelarPlan(plan.id);
            avisar('exito', respuesta.message);
            recargar();
        } catch (e) {
            avisar('peligro', mensajeDeError(e));
        } finally {
            setCancelando(null);
        }
    };

    return (
        <>
            {aviso && (
                <Alerta key={aviso.clave} tipo={aviso.tipo} cerrable>
                    {aviso.texto}
                </Alerta>
            )}

            <div className="card card-body mb-3">
                <div className="d-flex flex-wrap align-items-center gap-2">
                    <div>
                        <label htmlFor="planes-estado" className="visually-hidden">
                            Estado
                        </label>
                        <select
                            id="planes-estado"
                            className="form-select"
                            value={estado}
                            onChange={(e) => {
                                setEstado(e.target.value as '' | EstadoPlan);
                                setPagina(1);
                            }}
                        >
                            <option value="">-- Todos los estados --</option>
                            <option value="vigente">Vigente</option>
                            <option value="completado">Completado</option>
                            <option value="cancelado">Cancelado</option>
                        </select>
                    </div>
                    {usuario && (
                        <span className="badge text-bg-light d-inline-flex align-items-center gap-2 fs-6 fw-normal">
                            <i className="bi bi-person" aria-hidden />
                            Planes de <strong>{usuario.nombre_completo}</strong>
                            <button
                                type="button"
                                className="btn-close"
                                style={{ fontSize: '.6rem' }}
                                aria-label="Quitar filtro de estudiante"
                                onClick={() => {
                                    setUsuario(null);
                                    setPagina(1);
                                }}
                            />
                        </span>
                    )}
                    <Boton className="ms-auto" icono="bi-plus-lg" onClick={() => setCreando(true)}>
                        Nuevo plan
                    </Boton>
                </div>
            </div>

            {error && <Alerta tipo="peligro">{error}</Alerta>}
            {cargando && !datos ? (
                <Cargando />
            ) : (
                datos && (
                    <>
                        <Tabla
                            filas={datos.data}
                            clave={(p) => p.id}
                            vacio="No hay planes de pago que coincidan con el filtro."
                            claseFila={(p) => (p.estado === 'cancelado' ? 'table-secondary' : '')}
                            columnas={[
                                {
                                    titulo: 'Estudiante',
                                    celda: (p) =>
                                        p.usuario && (
                                            <button
                                                type="button"
                                                className="btn btn-link p-0 text-start fw-medium"
                                                title="Ver solo los planes de este estudiante"
                                                onClick={() => {
                                                    setUsuario(p.usuario ?? null);
                                                    setPagina(1);
                                                }}
                                            >
                                                {p.usuario.nombre_completo}
                                            </button>
                                        ),
                                },
                                { titulo: 'Concepto', celda: (p) => p.concepto },
                                { titulo: 'Total', celda: (p) => <span className="fw-semibold">{formatearMoneda(p.monto_total)}</span>, className: 'text-end' },
                                {
                                    titulo: 'Avance',
                                    celda: (p) => (
                                        <span className="small">
                                            {p.cuotas_pagadas ?? 0} / {p.cantidad_cuotas} cuotas
                                        </span>
                                    ),
                                },
                                { titulo: 'Inicio', celda: (p) => <span className="small">{formatearFecha(p.fecha_inicio)}</span> },
                                { titulo: 'Estado', celda: (p) => <Insignia tono={estadoPlan[p.estado].tono}>{estadoPlan[p.estado].texto}</Insignia> },
                                {
                                    titulo: 'Acciones',
                                    className: 'text-end',
                                    celda: (p) => (
                                        <div className="acciones">
                                            <button type="button" className="btn-accion" title="Ver cuotas" onClick={() => setViendo(p)}>
                                                <i className="bi bi-eye" aria-hidden />
                                                <span className="visually-hidden">Cuotas</span>
                                            </button>
                                            {p.estado === 'vigente' && (
                                                <button
                                                    type="button"
                                                    className="btn-accion peligro"
                                                    title="Cancelar plan"
                                                    disabled={cancelando !== null}
                                                    onClick={() => cancelar(p)}
                                                >
                                                    {cancelando === p.id ? (
                                                        <span className="spinner-border spinner-border-sm" aria-hidden />
                                                    ) : (
                                                        <i className="bi bi-x-circle" aria-hidden />
                                                    )}
                                                    <span className="visually-hidden">Cancelar</span>
                                                </button>
                                            )}
                                        </div>
                                    ),
                                },
                            ]}
                        />
                        <Paginacion meta={datos.meta} alCambiar={setPagina} />
                    </>
                )
            )}

            <ModalCrearPlan
                abierto={creando}
                alCerrar={() => setCreando(false)}
                alGuardar={(mensaje) => {
                    avisar('exito', mensaje);
                    recargar();
                }}
            />

            <Modal abierto={viendo !== null} titulo={viendo ? `Cuotas: ${viendo.concepto}` : ''} ancho="lg" alCerrar={() => setViendo(null)}>
                {viendo && (
                    <>
                        <dl className="row mb-3">
                            <dt className="col-sm-3 text-secondary">Estudiante</dt>
                            <dd className="col-sm-9">{viendo.usuario?.nombre_completo ?? '--'}</dd>
                            <dt className="col-sm-3 text-secondary">Pagado</dt>
                            <dd className="col-sm-9 mb-0">
                                {formatearMoneda(viendo.monto_pagado ?? 0)} de {formatearMoneda(viendo.monto_total)}{' '}
                                <Insignia tono={estadoPlan[viendo.estado].tono}>{estadoPlan[viendo.estado].texto}</Insignia>
                            </dd>
                        </dl>
                        <CuotasDelPlan cuotas={viendo.cuotas} />
                    </>
                )}
            </Modal>
        </>
    );
}
