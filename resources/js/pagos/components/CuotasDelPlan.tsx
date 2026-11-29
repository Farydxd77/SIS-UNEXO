import type { ReactNode } from 'react';
import { Insignia, Tabla } from '@/components';
import { formatearFecha, formatearMoneda } from '@/lib/formato';
import { estadoCuota, formatearFechaHora } from '../tarjetas';
import type { Cuota } from '../tipos';

/** Tabla de cuotas de un plan (la usan el estudiante y el administrador). */
export function CuotasDelPlan({ cuotas, accion }: { cuotas: Cuota[]; accion?: (cuota: Cuota) => ReactNode }) {
    return (
        <Tabla
            filas={cuotas}
            clave={(c) => c.id}
            columnas={[
                { titulo: 'N.º', celda: (c) => c.numero },
                { titulo: 'Vence', celda: (c) => formatearFecha(c.fecha_vencimiento) },
                { titulo: 'Monto', celda: (c) => formatearMoneda(c.monto), className: 'text-right' },
                { titulo: 'Estado', celda: (c) => <Insignia tono={estadoCuota[c.estado].tono}>{estadoCuota[c.estado].texto}</Insignia> },
                { titulo: 'Pagada el', celda: (c) => formatearFechaHora(c.pagada_en) },
                ...(accion ? [{ titulo: 'Acción', celda: accion }] : []),
            ]}
        />
    );
}
