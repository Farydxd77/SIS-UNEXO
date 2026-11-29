import { useState } from 'react';
import { Alerta, Cargando, Insignia, Paginacion, Selector, Tabla, Tarjeta } from '@/components';
import { formatearMoneda } from '@/lib/formato';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { misPagosApi } from '../api';
import { estadoPago, formatearFechaHora } from '../tarjetas';
import type { EstadoPago } from '../tipos';

export function PestanaHistorial({ version }: { version: number }) {
    const [pagina, setPagina] = useState(1);
    const [estado, setEstado] = useState<'' | EstadoPago>('');
    const { datos, cargando, error } = useConsulta(() => misPagosApi.historial(pagina, estado), [pagina, estado, version]);

    return (
        <Tarjeta
            titulo="Historial de pagos"
            acciones={
                <Selector
                    etiqueta="Estado"
                    vacio="Todos"
                    opciones={[
                        { valor: 'aprobado', texto: 'Aprobados' },
                        { valor: 'rechazado', texto: 'Rechazados' },
                    ]}
                    value={estado}
                    onChange={(e) => {
                        setEstado(e.target.value as '' | EstadoPago);
                        setPagina(1);
                    }}
                />
            }
        >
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
                                { titulo: 'Fecha', celda: (p) => formatearFechaHora(p.fecha) },
                                { titulo: 'Concepto', celda: (p) => p.concepto },
                                { titulo: 'Método', celda: (p) => p.metodo?.descripcion },
                                { titulo: 'Monto', celda: (p) => formatearMoneda(p.monto), className: 'text-right' },
                                {
                                    titulo: 'Estado',
                                    celda: (p) => (
                                        <span title={p.mensaje ?? undefined}>
                                            <Insignia tono={estadoPago[p.estado].tono}>{estadoPago[p.estado].texto}</Insignia>
                                        </span>
                                    ),
                                },
                                { titulo: 'Código', celda: (p) => <span className="font-mono text-xs">{p.codigo_transaccion}</span> },
                            ]}
                        />
                        <Paginacion meta={datos.meta} alCambiar={setPagina} />
                    </>
                )
            )}
        </Tarjeta>
    );
}
