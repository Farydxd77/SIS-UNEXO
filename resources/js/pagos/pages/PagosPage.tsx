import { useState } from 'react';
import { formatearFecha, formatearMoneda } from '@/lib/formato';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { misPagosApi } from '../api';
import { PestanaHistorial } from '../components/PestanaHistorial';
import { PestanaMetodos } from '../components/PestanaMetodos';
import { PestanaPagar } from '../components/PestanaPagar';
import { PestanaPlanes } from '../components/PestanaPlanes';
import { Pestanas } from '../components/Pestanas';

type Pestana = 'metodos' | 'pagar' | 'planes' | 'historial';

const pestanas: { id: Pestana; texto: string }[] = [
    { id: 'metodos', texto: 'Métodos de pago' },
    { id: 'pagar', texto: 'Pagar' },
    { id: 'planes', texto: 'Mis planes' },
    { id: 'historial', texto: 'Historial' },
];

export function PagosPage() {
    const [activa, setActiva] = useState<Pestana>('metodos');
    const [version, setVersion] = useState(0);
    const metodos = useConsulta(() => misPagosApi.metodos(), []);
    const resumen = useConsulta(() => misPagosApi.resumen(), [version]);
    const alPagar = () => setVersion((v) => v + 1);
    const proxima = resumen.datos?.proxima_cuota;

    return (
        <>
            <EncabezadoPagina titulo="Mis pagos" descripcion="Métodos de pago, pagos únicos y planes de cuotas." />

            <section aria-label="Resumen de pagos" className="mb-6 grid gap-4 sm:grid-cols-3">
                <Indicador titulo="Total pagado" valor={formatearMoneda(resumen.datos?.total_pagado ?? 0)} detalle={`${resumen.datos?.cantidad_pagos ?? 0} pagos aprobados`} />
                <Indicador
                    titulo="Pendiente en planes"
                    valor={formatearMoneda(resumen.datos?.total_pendiente ?? 0)}
                    detalle={resumen.datos?.cuotas_vencidas ? `${resumen.datos.cuotas_vencidas} cuota(s) vencida(s)` : 'Sin cuotas vencidas'}
                    alerta={Boolean(resumen.datos?.cuotas_vencidas)}
                />
                <Indicador
                    titulo="Próxima cuota"
                    valor={proxima ? formatearMoneda(proxima.monto) : '—'}
                    detalle={proxima ? `${proxima.concepto} · vence ${formatearFecha(proxima.fecha_vencimiento)}` : 'No tienes cuotas pendientes'}
                    alerta={proxima?.estado === 'vencida'}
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

function Indicador({ titulo, valor, detalle, alerta = false }: { titulo: string; valor: string; detalle: string; alerta?: boolean }) {
    return (
        <div className="rounded-tema border border-borde bg-superficie p-4 shadow-sm">
            <p className="text-sm text-texto-suave">{titulo}</p>
            <p className="mt-1 text-2xl font-bold text-texto">{valor}</p>
            <p className={`mt-1 truncate text-sm ${alerta ? 'text-peligro' : 'text-texto-suave'}`}>{detalle}</p>
        </div>
    );
}
