import { useState } from 'react';
import { Alerta, Cargando, Insignia, Paginacion, Tabla } from '@/components';
import { formatearMoneda } from '@/lib/formato';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { administrarPagosApi } from '../api';
import { estadoPago, formatearFechaHora } from '../tarjetas';
import type { EstadoPago, FiltrosTransacciones, TipoMetodo } from '../tipos';

const sinFiltros: FiltrosTransacciones = { estado: '', tipo: '', buscar: '', desde: '', hasta: '', page: 1 };

const iconosMetodo: Record<TipoMetodo, string> = {
    tarjeta: 'bi-credit-card-2-front',
    qr_simple: 'bi-qr-code',
    transferencia: 'bi-bank',
};

export function TransaccionesAdmin() {
    const [borrador, setBorrador] = useState<FiltrosTransacciones>(sinFiltros);
    const [filtros, setFiltros] = useState<FiltrosTransacciones>(sinFiltros);
    const { datos, cargando, error } = useConsulta('pagos.transacciones', () => administrarPagosApi.transacciones(filtros), [filtros]);
    const hayFiltros = filtros.buscar !== '' || filtros.estado !== '' || filtros.tipo !== '' || filtros.desde !== '' || filtros.hasta !== '';

    return (
        <>
            <form
                className="card card-body mb-3"
                onSubmit={(e) => {
                    e.preventDefault();
                    setFiltros({ ...borrador, page: 1 });
                }}
            >
                <div className="row g-2">
                    <div className="col-md-6 col-xl-4">
                        <label htmlFor="tx-buscar" className="visually-hidden">
                            Buscar
                        </label>
                        <input
                            id="tx-buscar"
                            type="text"
                            className="form-control"
                            placeholder="Código, concepto o estudiante..."
                            maxLength={100}
                            value={borrador.buscar}
                            onChange={(e) => setBorrador({ ...borrador, buscar: e.target.value })}
                        />
                    </div>
                    <div className="col-6 col-md-3 col-xl-2">
                        <label htmlFor="tx-estado" className="visually-hidden">
                            Estado
                        </label>
                        <select
                            id="tx-estado"
                            className="form-select"
                            value={borrador.estado}
                            onChange={(e) => setBorrador({ ...borrador, estado: e.target.value as '' | EstadoPago })}
                        >
                            <option value="">-- Todos los estados --</option>
                            <option value="aprobado">Aprobado</option>
                            <option value="rechazado">Rechazado</option>
                            <option value="pendiente">Pendiente</option>
                        </select>
                    </div>
                    <div className="col-6 col-md-3 col-xl-2">
                        <label htmlFor="tx-tipo" className="visually-hidden">
                            Método
                        </label>
                        <select
                            id="tx-tipo"
                            className="form-select"
                            value={borrador.tipo}
                            onChange={(e) => setBorrador({ ...borrador, tipo: e.target.value as '' | TipoMetodo })}
                        >
                            <option value="">-- Todos los métodos --</option>
                            <option value="tarjeta">Tarjeta</option>
                            <option value="qr_simple">QR Simple</option>
                            <option value="transferencia">Transferencia</option>
                        </select>
                    </div>
                    <div className="col-md-9 col-xl-4">
                        <div className="input-group">
                            <label htmlFor="tx-desde" className="input-group-text">
                                Desde
                            </label>
                            <input
                                id="tx-desde"
                                type="date"
                                className="form-control"
                                value={borrador.desde}
                                onChange={(e) => setBorrador({ ...borrador, desde: e.target.value })}
                            />
                            <label htmlFor="tx-hasta" className="input-group-text">
                                Hasta
                            </label>
                            <input
                                id="tx-hasta"
                                type="date"
                                className="form-control"
                                value={borrador.hasta}
                                onChange={(e) => setBorrador({ ...borrador, hasta: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="col-md-3 col-xl-12 d-flex gap-2">
                        <button className="btn btn-secondary px-4" type="submit">
                            Filtrar
                        </button>
                        {hayFiltros && (
                            <button
                                type="button"
                                className="btn btn-outline-danger"
                                title="Limpiar filtros"
                                onClick={() => {
                                    setBorrador(sinFiltros);
                                    setFiltros(sinFiltros);
                                }}
                            >
                                X
                            </button>
                        )}
                    </div>
                </div>
            </form>

            {error && <Alerta tipo="peligro">{error}</Alerta>}
            {cargando && !datos ? (
                <Cargando />
            ) : (
                datos && (
                    <>
                        <Tabla
                            filas={datos.data}
                            clave={(p) => p.id}
                            vacio="No hay transacciones que coincidan con el filtro."
                            columnas={[
                                { titulo: 'Fecha', celda: (p) => <span className="small text-nowrap">{formatearFechaHora(p.fecha)}</span> },
                                {
                                    titulo: 'Estudiante',
                                    celda: (p) => (
                                        <>
                                            {p.usuario?.nombre_completo}
                                            <br />
                                            <span className="small text-secondary">{p.usuario?.email}</span>
                                        </>
                                    ),
                                },
                                { titulo: 'Concepto', celda: (p) => p.concepto },
                                {
                                    titulo: 'Método',
                                    celda: (p) =>
                                        p.metodo ? (
                                            <span className="small">
                                                <i className={`bi ${iconosMetodo[p.metodo.tipo]} me-1 text-secondary`} aria-hidden />
                                                {p.metodo.descripcion}
                                            </span>
                                        ) : (
                                            <span className="text-secondary small">--</span>
                                        ),
                                },
                                { titulo: 'Monto', celda: (p) => <span className="fw-semibold">{formatearMoneda(p.monto)}</span>, className: 'text-end' },
                                {
                                    titulo: 'Estado',
                                    celda: (p) => (
                                        <span title={p.mensaje ?? undefined}>
                                            <Insignia tono={estadoPago[p.estado].tono}>{estadoPago[p.estado].texto}</Insignia>
                                        </span>
                                    ),
                                },
                                { titulo: 'Código', celda: (p) => <span className="font-monospace small text-secondary">{p.codigo_transaccion}</span> },
                            ]}
                        />
                        <Paginacion meta={datos.meta} alCambiar={(page) => setFiltros({ ...filtros, page })} />
                    </>
                )
            )}
        </>
    );
}
