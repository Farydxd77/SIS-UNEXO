import { useState } from 'react';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { PlanesAdmin } from '../components/PlanesAdmin';
import { Pestanas } from '../components/Pestanas';
import { TransaccionesAdmin } from '../components/TransaccionesAdmin';

type Pestana = 'transacciones' | 'planes';

export function AdministrarPagosPage() {
    const [activa, setActiva] = useState<Pestana>('transacciones');

    return (
        <>
            <EncabezadoPagina titulo="Pagos" descripcion="Transacciones y planes de pago de todos los estudiantes." />
            <Pestanas
                etiqueta="Secciones de administración de pagos"
                pestanas={[
                    { id: 'transacciones', texto: 'Transacciones', icono: 'bi-receipt' },
                    { id: 'planes', texto: 'Planes de pago', icono: 'bi-calendar-check' },
                ]}
                activa={activa}
                alCambiar={setActiva}
            />
            <div role="tabpanel">{activa === 'transacciones' ? <TransaccionesAdmin /> : <PlanesAdmin />}</div>
        </>
    );
}
