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
    const { datos: planes, cargando, error, recargar } = useConsulta('mis-pagos.planes', () => misPagosApi.planes(), []);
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
        <>
            {error && <Alerta tipo="peligro">{error}</Alerta>}
            {resultado && <ResultadoPago pago={resultado} />}

            {planes?.length === 0 && (
                <div className="card">
                    <div className="card-body text-center text-secondary py-5">
                        <i className="bi bi-calendar-x fs-2 d-block mb-2" aria-hidden />
                        No tienes planes de pago. La administración los crea a pedido.
                    </div>
                </div>
            )}

            {planes?.map((plan) => {
                const siguiente = plan.estado === 'vigente' ? plan.cuotas.find((c) => c.estado !== 'pagada') : undefined;
                const avance = plan.monto_total > 0 ? Math.round(((plan.monto_pagado ?? 0) * 100) / plan.monto_total) : 0;

                return (
                    <Tarjeta
                        key={plan.id}
                        className="mb-4"
                        sinRelleno
                        titulo={plan.concepto}
                        acciones={<Insignia tono={estadoPlan[plan.estado].tono}>{estadoPlan[plan.estado].texto}</Insignia>}
                    >
                        <div className="card-body">
                            <div className="d-flex flex-wrap justify-content-between gap-2 small text-secondary mb-2">
                                <span>
                                    <i className="bi bi-calendar3 me-1" aria-hidden />
                                    {plan.cantidad_cuotas} cuota(s) mensual(es) &middot; desde {formatearFecha(plan.fecha_inicio)}
                                </span>
                                <span>
                                    Pagado <strong className="text-unexo">{formatearMoneda(plan.monto_pagado ?? 0)}</strong> de {formatearMoneda(plan.monto_total)}
                                </span>
                            </div>
                            <div
                                className="progress"
                                role="progressbar"
                                aria-valuenow={avance}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label={`Avance del plan: ${avance}%`}
                            >
                                <div className="progress-bar" style={{ width: `${avance}%` }} />
                            </div>
                            {siguiente && !metodos?.length && (
                                <div className="small text-danger mt-2">
                                    <i className="bi bi-exclamation-triangle me-1" aria-hidden />
                                    Registra un método de pago para pagar tus cuotas.
                                </div>
                            )}
                        </div>

                        <CuotasDelPlan
                            cuotas={plan.cuotas}
                            accion={(cuota) =>
                                siguiente?.id === cuota.id ? (
                                    <Boton tamano="sm" icono="bi-cash-coin" onClick={() => abrir(plan, cuota)} disabled={!metodos?.length}>
                                        Pagar cuota
                                    </Boton>
                                ) : null
                            }
                        />
                    </Tarjeta>
                );
            })}

            <Modal
                abierto={aPagar !== null}
                titulo="Pagar cuota"
                alCerrar={() => setAPagar(null)}
                pie={
                    <>
                        <Boton variante="contorno" onClick={() => setAPagar(null)} disabled={enviando}>
                            Cancelar
                        </Boton>
                        <Boton icono="bi-lock" onClick={pagar} cargando={enviando}>
                            Pagar {aPagar && formatearMoneda(aPagar.cuota.monto)}
                        </Boton>
                    </>
                }
            >
                {aPagar && (
                    <>
                        {errorPago && <Alerta tipo="peligro">{errorPago}</Alerta>}
                        <dl className="row mb-3">
                            <dt className="col-sm-4 text-secondary">Plan</dt>
                            <dd className="col-sm-8">{aPagar.plan.concepto}</dd>
                            <dt className="col-sm-4 text-secondary">Cuota</dt>
                            <dd className="col-sm-8">
                                {aPagar.cuota.numero} de {aPagar.plan.cantidad_cuotas}
                            </dd>
                            <dt className="col-sm-4 text-secondary">Vence</dt>
                            <dd className="col-sm-8">
                                {formatearFecha(aPagar.cuota.fecha_vencimiento)}{' '}
                                <Insignia tono={estadoCuota[aPagar.cuota.estado].tono}>{estadoCuota[aPagar.cuota.estado].texto}</Insignia>
                            </dd>
                            <dt className="col-sm-4 text-secondary">Monto</dt>
                            <dd className="col-sm-8 mb-0 fw-semibold">{formatearMoneda(aPagar.cuota.monto)}</dd>
                        </dl>
                        <Selector
                            className="mb-0"
                            etiqueta="Método de pago"
                            required
                            vacio="-- Elige un método --"
                            opciones={(metodos ?? []).map((m) => ({ valor: m.id, texto: m.descripcion }))}
                            value={metodoId}
                            onChange={(e) => setMetodoId(e.target.value)}
                        />
                    </>
                )}
            </Modal>
        </>
    );
}
