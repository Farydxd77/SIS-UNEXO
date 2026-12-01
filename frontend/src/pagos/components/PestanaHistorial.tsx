import { useState } from 'react';
import { Alerta, Cargando, Insignia, Paginacion, Tabla } from '@/components';
import { formatearMoneda } from '@/lib/formato';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { misPagosApi } from '../api';
import { estadoPago, formatearFechaHora } from '../tarjetas';
import type { EstadoPago } from '../tipos';

export function PestanaHistorial({ version }: { version: number }) {
    const [pagina, setPagina] = useState(1);
    const [estado, setEstado] = useState<'' | EstadoPago>('');
    const { datos, cargando, error } = useConsulta('mis-pagos.historial', () => misPagosApi.historial(pagina, estado), [pagina, estado, version]);

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h5 className="mb-0">Historial de pagos</h5>
                <div>
                    <label htmlFor="historial-estado" className="visually-hidden">
                        Estado
                    </label>
                    <select
                        id="historial-estado"
                        className="form-select"
                        value={estado}
                        onChange={(e) => {
                            setEstado(e.target.value as '' | EstadoPago);
                            setPagina(1);
                        }}
                    >
                        <option value="">-- Todos --</option>
                        <option value="aprobado">Aprobados</option>
                        <option value="rechazado">Rechazados</option>
                        <option value="pendiente">Pendientes</option>
                    </select>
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
                            vacio="Todavía no realizaste pagos."
                            columnas={[
                                { titulo: 'Fecha', celda: (p) => <span className="small">{formatearFechaHora(p.fecha)}</span> },
                                { titulo: 'Concepto', celda: (p) => p.concepto },
                                { titulo: 'Método', celda: (p) => p.metodo?.descripcion ?? '--' },
                                { titulo: 'Monto', celda: (p) => <span className="fw-semibold">{formatearMoneda(p.monto)}</span>, className: 'text-end' },
                                {
                                    titulo: 'Estado',
                                    celda: (p) => (
                                        <>
                                            <Insignia tono={estadoPago[p.estado].tono}>{estadoPago[p.estado].texto}</Insignia>
                                            {p.estado === 'rechazado' && p.mensaje && <div className="small text-secondary mt-1">{p.mensaje}</div>}
                                        </>
                                    ),
                                },
                                { titulo: 'Código', celda: (p) => <span className="font-monospace small text-secondary">{p.codigo_transaccion}</span> },
                            ]}
                        />
                        <Paginacion meta={datos.meta} alCambiar={setPagina} />
                    </>
                )
            )}
        </>
    );
}
