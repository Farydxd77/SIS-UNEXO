import { useState } from 'react';
import { Alerta, Boton, Campo, Cargando, Insignia, Paginacion, Selector, Tabla, Tarjeta } from '@/components';
import { formatearMoneda } from '@/lib/formato';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { administrarPagosApi } from '../api';
import { estadoPago, formatearFechaHora } from '../tarjetas';
import type { EstadoPago, FiltrosTransacciones, TipoMetodo } from '../tipos';

const sinFiltros: FiltrosTransacciones = { estado: '', tipo: '', buscar: '', desde: '', hasta: '', page: 1 };

export function TransaccionesAdmin() {
    const [borrador, setBorrador] = useState<FiltrosTransacciones>(sinFiltros);
    const [filtros, setFiltros] = useState<FiltrosTransacciones>(sinFiltros);
    const { datos, cargando, error } = useConsulta(() => administrarPagosApi.transacciones(filtros), [filtros]);

    return (
        <Tarjeta titulo="Transacciones">
            <form
                className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
                onSubmit={(e) => {
                    e.preventDefault();
                    setFiltros({ ...borrador, page: 1 });
                }}
            >
                <Campo
                    etiqueta="Buscar"
                    className="lg:col-span-2"
                    placeholder="Código, concepto o estudiante"
                    maxLength={100}
                    value={borrador.buscar}
                    onChange={(e) => setBorrador({ ...borrador, buscar: e.target.value })}
                />
                <Selector
                    etiqueta="Estado"
                    vacio="Todos"
                    opciones={[
                        { valor: 'aprobado', texto: 'Aprobado' },
                        { valor: 'rechazado', texto: 'Rechazado' },
                    ]}
                    value={borrador.estado}
                    onChange={(e) => setBorrador({ ...borrador, estado: e.target.value as '' | EstadoPago })}
                />
                <Selector
                    etiqueta="Método"
                    vacio="Todos"
                    opciones={[
                        { valor: 'tarjeta', texto: 'Tarjeta' },
                        { valor: 'qr_simple', texto: 'QR Simple' },
                        { valor: 'transferencia', texto: 'Transferencia' },
                    ]}
                    value={borrador.tipo}
                    onChange={(e) => setBorrador({ ...borrador, tipo: e.target.value as '' | TipoMetodo })}
                />
                <Campo etiqueta="Desde" type="date" value={borrador.desde} onChange={(e) => setBorrador({ ...borrador, desde: e.target.value })} />
                <Campo etiqueta="Hasta" type="date" value={borrador.hasta} onChange={(e) => setBorrador({ ...borrador, hasta: e.target.value })} />
                <div className="flex gap-2 sm:col-span-2 lg:col-span-6">
                    <Boton type="submit">Filtrar</Boton>
                    <Boton
                        type="button"
                        variante="secundario"
                        onClick={() => {
                            setBorrador(sinFiltros);
                            setFiltros(sinFiltros);
                        }}
                    >
                        Limpiar
                    </Boton>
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
                            vacio="No hay transacciones con esos filtros."
                            columnas={[
                                { titulo: 'Fecha', celda: (p) => formatearFechaHora(p.fecha) },
                                {
                                    titulo: 'Estudiante',
                                    celda: (p) => (
                                        <>
                                            <span className="block font-semibold">{p.usuario?.nombre_completo}</span>
                                            <span className="text-xs text-texto-suave">{p.usuario?.email}</span>
                                        </>
                                    ),
                                },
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
                        <Paginacion meta={datos.meta} alCambiar={(page) => setFiltros({ ...filtros, page })} />
                    </>
                )
            )}
        </Tarjeta>
    );
}
