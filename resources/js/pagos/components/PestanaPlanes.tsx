import { useState } from 'react';
import { Alerta, Boton, Cargando, Insignia, Modal, Selector, Tarjeta } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { formatearFecha, formatearMoneda } from '@/lib/formato';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { misPagosApi } from '../api';
import { estadoCuota, estadoPlan } from '../tarjetas';
import type { Cuota, MetodoPago, Pago, PlanPago } from '../tipos';
import { CuotasDelPlan } from './CuotasDelPlan';
import { ResultadoPago } from './ResultadoPago';

interface Props {
    metodos: MetodoPago[] | null;
    alPagar: () => void;
}

export function PestanaPlanes({ metodos, alPagar }: Props) {
    const { datos: planes, cargando, error, recargar } = useConsulta(() => misPagosApi.planes(), []);
    const [aPagar, setAPagar] = useState<{ plan: PlanPago; cuota: Cuota } | null>(null);
    const [metodoId, setMetodoId] = useState('');
    const [errorPago, setErrorPago] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);
    const [resultado, setResultado] = useState<Pago | null>(null);

    const abrir = (plan: PlanPago, cuota: Cuota) => {
        setAPagar({ plan, cuota });
        setErrorPago(null);
        setMetodoId(String((metodos?.find((m) => m.predeterminado) ?? metodos?.[0])?.id ?? ''));
    };

    const pagar = async () => {
        if (!aPagar) {
            return;
        }
        if (!metodoId) {
            setErrorPago('Elige un método de pago.');
            return;
        }
        setEnviando(true);
        try {
            const respuesta = await misPagosApi.pagarCuota(aPagar.cuota.id, Number(metodoId));
            setResultado(respuesta.data);
            setAPagar(null);
            recargar();
            alPagar();
        } catch (e) {
            const campos = erroresDeCampo(e);
            setErrorPago(campos.cuota ?? campos.metodo_pago_id ?? mensajeDeError(e));
        } finally {
            setEnviando(false);
        }
    };

    if (cargando && !planes) {
        return <Cargando />;
    }

    return (
        <div className="space-y-4">
            {error && <Alerta tipo="peligro">{error}</Alerta>}
            {resultado && <ResultadoPago pago={resultado} />}

            {planes?.length === 0 && (
                <Tarjeta>
                    <p className="py-4 text-center text-texto-suave">No tienes planes de pago. La administración los crea a pedido.</p>
                </Tarjeta>
            )}

            {planes?.map((plan) => {
                const siguiente = plan.estado === 'vigente' ? plan.cuotas.find((c) => c.estado !== 'pagada') : undefined;
                const avance = plan.monto_total > 0 ? Math.round(((plan.monto_pagado ?? 0) * 100) / plan.monto_total) : 0;

                return (
                    <Tarjeta
                        key={plan.id}
                        titulo={plan.concepto}
                        acciones={<Insignia tono={estadoPlan[plan.estado].tono}>{estadoPlan[plan.estado].texto}</Insignia>}
                    >
                        <div className="mb-4 space-y-2">
                            <p className="text-sm text-texto-suave">
                                {plan.cantidad_cuotas} cuotas mensuales · Pagado {formatearMoneda(plan.monto_pagado ?? 0)} de{' '}
                                {formatearMoneda(plan.monto_total)}
                            </p>
                            <div
                                role="progressbar"
                                aria-valuenow={avance}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label={`Avance del plan: ${avance}%`}
                                className="h-2 overflow-hidden rounded-full bg-superficie-2"
                            >
                                <div className="h-full bg-exito" style={{ width: `${avance}%` }} />
                            </div>
                        </div>

                        <CuotasDelPlan
                            cuotas={plan.cuotas}
                            accion={(cuota) =>
                                siguiente?.id === cuota.id ? (
                                    <Boton className="px-3 py-1 text-sm" onClick={() => abrir(plan, cuota)} disabled={!metodos?.length}>
                                        Pagar cuota
                                    </Boton>
                                ) : null
                            }
                        />
                        {siguiente && !metodos?.length && (
                            <p className="mt-2 text-sm text-aviso">Registra un método de pago para pagar tus cuotas.</p>
                        )}
                    </Tarjeta>
                );
            })}

            <Modal
                abierto={aPagar !== null}
                titulo="Pagar cuota"
                alCerrar={() => setAPagar(null)}
                pie={
                    <>
                        <Boton variante="secundario" onClick={() => setAPagar(null)} disabled={enviando}>
                            Cancelar
                        </Boton>
                        <Boton onClick={pagar} cargando={enviando}>
                            Pagar {aPagar && formatearMoneda(aPagar.cuota.monto)}
                        </Boton>
                    </>
                }
            >
                {aPagar && (
                    <div className="space-y-4">
                        {errorPago && <Alerta tipo="peligro">{errorPago}</Alerta>}
                        <p>
                            {aPagar.plan.concepto}: cuota <strong>{aPagar.cuota.numero}</strong> de {aPagar.plan.cantidad_cuotas}, vence el{' '}
                            {formatearFecha(aPagar.cuota.fecha_vencimiento)}{' '}
                            <Insignia tono={estadoCuota[aPagar.cuota.estado].tono}>{estadoCuota[aPagar.cuota.estado].texto}</Insignia>
                        </p>
                        <Selector
                            etiqueta="Método de pago"
                            required
                            vacio="Elige un método"
                            opciones={(metodos ?? []).map((m) => ({ valor: m.id, texto: m.descripcion }))}
                            value={metodoId}
                            onChange={(e) => setMetodoId(e.target.value)}
                        />
                    </div>
                )}
            </Modal>
        </div>
    );
}
