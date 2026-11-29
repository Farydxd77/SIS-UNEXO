import type { ReactNode } from 'react';
import { Insignia } from '@/components';
import { formatearFecha, formatearMoneda } from '@/lib/formato';
import { estadoCuota, formatearFechaHora } from '../tarjetas';
import type { Cuota } from '../tipos';

/**
 * Tabla de cuotas de un plan (la usan el estudiante y el administrador).
 * Sin card propia: va dentro de la tarjeta del plan o de un modal.
 */
export function CuotasDelPlan({ cuotas, accion }: { cuotas: Cuota[]; accion?: (cuota: Cuota) => ReactNode }) {
    return (
        <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 tabla-compacta">
                <thead className="table-light">
                    <tr>
                        <th scope="col" style={{ width: 60 }}>
                            N.º
                        </th>
                        <th scope="col">Vence</th>
                        <th scope="col" className="text-end">
                            Monto
                        </th>
                        <th scope="col">Estado</th>
                        <th scope="col">Pagada el</th>
                        {accion && (
                            <th scope="col" className="text-end">
                                Acción
                            </th>
                        )}
                    </tr>
                </thead>
                <tbody>
                    {cuotas.map((cuota) => (
                        <tr key={cuota.id}>
                            <td className="text-secondary">{cuota.numero}</td>
                            <td>{formatearFecha(cuota.fecha_vencimiento)}</td>
                            <td className="text-end fw-semibold">{formatearMoneda(cuota.monto)}</td>
                            <td>
                                <Insignia tono={estadoCuota[cuota.estado].tono}>{estadoCuota[cuota.estado].texto}</Insignia>
                            </td>
                            <td className="small">{cuota.pagada_en ? formatearFechaHora(cuota.pagada_en) : <span className="text-secondary">--</span>}</td>
                            {accion && <td className="text-end">{accion(cuota)}</td>}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
