import { useState } from 'react';
import { formatearFecha, formatearMoneda } from '@/lib/formato';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { misPagosApi } from '../api';
import { PestanaHistorial } from '../components/PestanaHistorial';
import { PestanaMetodos } from '../components/PestanaMetodos';
import { PestanaPagar } from '../components/PestanaPagar';
import { PestanaPlanes } from '../components/PestanaPlanes';
import { Pestanas } from '../components/Pestanas';

type Pestana = 'metodos' | 'pagar' | 'planes' | 'historial';

const pestanas: { id: Pestana; texto: string; icono: string }[] = [
    { id: 'metodos', texto: 'Métodos de pago', icono: 'bi-credit-card' },
    { id: 'pagar', texto: 'Pagar', icono: 'bi-cash-coin' },
    { id: 'planes', texto: 'Mis planes', icono: 'bi-calendar-check' },
    { id: 'historial', texto: 'Historial', icono: 'bi-receipt' },
];

export function PagosPage() {
    const [activa, setActiva] = useState<Pestana>('metodos');
    const [version, setVersion] = useState(0);
    const metodos = useConsulta('mis-pagos.metodos', () => misPagosApi.metodos(), []);
    const resumen = useConsulta('mis-pagos.resumen', () => misPagosApi.resumen(), [version]);
    const alPagar = () => setVersion((v) => v + 1);
    const proxima = resumen.datos?.proxima_cuota;

    return (
        <>
            <div className="encabezado-pagina">
                <div>
                    <div className="antetitulo">Mi espacio</div>
                    <h2 className="text-unexo mb-1">Mis pagos</h2>
                    <p className="text-secondary mb-0">Métodos de pago, pagos únicos y planes de cuotas.</p>
                </div>
            </div>

            <section aria-label="Resumen de pagos" className="row g-3 mb-4">
                <Indicador
                    icono="bi-check2-circle"
                    titulo="Total pagado"
                    valor={formatearMoneda(resumen.datos?.total_pagado ?? 0)}
                    detalle={`${resumen.datos ? resumen.datos.cantidad_pagos : '…'} pago(s) aprobado(s)`}
                />
                <Indicador
                    icono="bi-hourglass-split"
                    titulo="Pendiente en planes"
                    valor={formatearMoneda(resumen.datos?.total_pendiente ?? 0)}
                    detalle={resumen.datos?.cuotas_vencidas ? `${resumen.datos.cuotas_vencidas} cuota(s) vencida(s)` : 'Sin cuotas vencidas'}
                />
                <Indicador
                    icono="bi-calendar-event"
                    titulo="Próxima cuota"
                    valor={proxima ? formatearMoneda(proxima.monto) : '--'}
                    detalle={
                        proxima
                            ? `${proxima.concepto} · ${proxima.estado === 'vencida' ? 'venció' : 'vence'} el ${formatearFecha(proxima.fecha_vencimiento)}`
                            : 'No tienes cuotas pendientes'
                    }
                />
            </section>

            <Pestanas etiqueta="Secciones de pagos" pestanas={pestanas} activa={activa} alCambiar={setActiva} />

            <div role="tabpanel">
                {activa === 'metodos' && (
                    <PestanaMetodos metodos={metodos.datos} cargando={metodos.cargando} error={metodos.error} recargar={metodos.recargar} />
                )}
                {activa === 'pagar' && <PestanaPagar metodos={metodos.datos} alPagar={alPagar} irAMetodos={() => setActiva('metodos')} />}
                {activa === 'planes' && <PestanaPlanes metodos={metodos.datos} alPagar={alPagar} />}
                {activa === 'historial' && <PestanaHistorial version={version} />}
            </div>
        </>
    );
}

/** Cifra del resumen, como las del panel (tarjeta-cifra). */
function Indicador({ icono, titulo, valor, detalle }: { icono: string; titulo: string; valor: string; detalle: string }) {
    return (
        <div className="col-md-4">
            <div className="tarjeta-cifra">
                <div className="d-flex justify-content-between align-items-start">
                    <span className="etiqueta">{titulo}</span>
                    <i className={`bi ${icono}`} aria-hidden />
                </div>
                <div className="numero">{valor}</div>
                <div className="detalle text-truncate">{detalle}</div>
            </div>
        </div>
    );
}
