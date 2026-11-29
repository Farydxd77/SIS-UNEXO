import { useState } from 'react';
import { Alerta, Boton, Cargando, Insignia, Modal, Paginacion, Selector, Tabla, Tarjeta } from '@/components';
import { mensajeDeError } from '@/lib/errores';
import { formatearFecha, formatearMoneda } from '@/lib/formato';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { administrarPagosApi } from '../api';
import { estadoPlan } from '../tarjetas';
import type { EstadoPlan, PlanPago, UsuarioResumen } from '../tipos';
import { CuotasDelPlan } from './CuotasDelPlan';
import { ModalCrearPlan } from './ModalCrearPlan';

export function PlanesAdmin() {
    const [pagina, setPagina] = useState(1);
    const [estado, setEstado] = useState<'' | EstadoPlan>('');
    const [usuario, setUsuario] = useState<UsuarioResumen | null>(null);
    const { datos, cargando, error, recargar } = useConsulta(
        () => administrarPagosApi.planes(pagina, estado, usuario?.id),
        [pagina, estado, usuario?.id],
    );
    const [creando, setCreando] = useState(false);
    const [viendo, setViendo] = useState<PlanPago | null>(null);
    const [aCancelar, setACancelar] = useState<PlanPago | null>(null);
    const [cancelando, setCancelando] = useState(false);
    const [aviso, setAviso] = useState<{ tipo: 'exito' | 'peligro'; texto: string } | null>(null);

    const cancelar = async () => {
        if (!aCancelar) {
            return;
        }
        setCancelando(true);
        try {
            const respuesta = await administrarPagosApi.cancelarPlan(aCancelar.id);
            setAviso({ tipo: 'exito', texto: respuesta.message });
            recargar();
        } catch (e) {
            setAviso({ tipo: 'peligro', texto: mensajeDeError(e) });
        } finally {
            setCancelando(false);
            setACancelar(null);
        }
    };

    return (
        <Tarjeta titulo="Planes de pago" acciones={<Boton onClick={() => setCreando(true)}>+ Crear plan</Boton>}>
            <div className="mb-4 flex flex-wrap items-end gap-3">
                <Selector
                    etiqueta="Estado"
                    vacio="Todos"
                    opciones={[
                        { valor: 'vigente', texto: 'Vigente' },
                        { valor: 'completado', texto: 'Completado' },
                        { valor: 'cancelado', texto: 'Cancelado' },
                    ]}
                    value={estado}
                    onChange={(e) => {
                        setEstado(e.target.value as '' | EstadoPlan);
                        setPagina(1);
                    }}
                />
                {usuario && (
                    <div className="flex items-center gap-2 rounded-tema border border-borde bg-superficie-2 px-3 py-2 text-sm">
                        Planes de <strong>{usuario.nombre_completo}</strong>
                        <button type="button" aria-label="Quitar filtro de estudiante" className="text-texto-suave hover:text-texto" onClick={() => setUsuario(null)}>
                            ×
                        </button>
                    </div>
                )}
            </div>

            <div className="space-y-4">
                {aviso && <Alerta tipo={aviso.tipo}>{aviso.texto}</Alerta>}
                {error && <Alerta tipo="peligro">{error}</Alerta>}
                {cargando && !datos ? (
                    <Cargando />
                ) : (
                    datos && (
                        <>
                            <Tabla
                                filas={datos.data}
                                clave={(p) => p.id}
                                vacio="No hay planes de pago."
                                columnas={[
                                    {
                                        titulo: 'Estudiante',
                                        celda: (p) =>
                                            p.usuario && (
                                                <button
                                                    type="button"
                                                    className="text-left font-semibold text-primario hover:underline"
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
                                    { titulo: 'Total', celda: (p) => formatearMoneda(p.monto_total), className: 'text-right' },
                                    { titulo: 'Avance', celda: (p) => `${p.cuotas_pagadas ?? 0} / ${p.cantidad_cuotas} cuotas` },
                                    { titulo: 'Inicio', celda: (p) => formatearFecha(p.fecha_inicio) },
                                    { titulo: 'Estado', celda: (p) => <Insignia tono={estadoPlan[p.estado].tono}>{estadoPlan[p.estado].texto}</Insignia> },
                                    {
                                        titulo: 'Acciones',
                                        celda: (p) => (
                                            <div className="flex gap-2">
                                                <Boton variante="secundario" className="px-3 py-1 text-sm" onClick={() => setViendo(p)}>
                                                    Ver cuotas
                                                </Boton>
                                                {p.estado === 'vigente' && (
                                                    <Boton variante="fantasma" className="px-3 py-1 text-sm text-peligro" onClick={() => setACancelar(p)}>
                                                        Cancelar
                                                    </Boton>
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
            </div>

            <ModalCrearPlan
                abierto={creando}
                alCerrar={() => setCreando(false)}
                alGuardar={(mensaje) => {
                    setAviso({ tipo: 'exito', texto: mensaje });
                    recargar();
                }}
            />

            <Modal abierto={viendo !== null} titulo={viendo ? `Cuotas: ${viendo.concepto}` : ''} ancho="lg" alCerrar={() => setViendo(null)}>
                {viendo && (
                    <div className="space-y-3">
                        <p className="text-sm text-texto-suave">
                            {viendo.usuario?.nombre_completo} · Pagado {formatearMoneda(viendo.monto_pagado ?? 0)} de {formatearMoneda(viendo.monto_total)}
                        </p>
                        <CuotasDelPlan cuotas={viendo.cuotas} />
                    </div>
                )}
            </Modal>

            <Modal
                abierto={aCancelar !== null}
                titulo="Cancelar plan de pagos"
                alCerrar={() => setACancelar(null)}
                pie={
                    <>
                        <Boton variante="secundario" onClick={() => setACancelar(null)}>
                            Volver
                        </Boton>
                        <Boton variante="peligro" cargando={cancelando} onClick={cancelar}>
                            Cancelar plan
                        </Boton>
                    </>
                }
            >
                <p>
                    ¿Cancelar el plan <strong>{aCancelar?.concepto}</strong> de {aCancelar?.usuario?.nombre_completo}? Las cuotas pendientes ya no se podrán
                    pagar. Los pagos realizados se conservan.
                </p>
            </Modal>
        </Tarjeta>
    );
}
