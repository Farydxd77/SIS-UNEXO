import { useEffect, useState, type FormEvent } from 'react';
import { Alerta, Boton, Campo, Modal, Selector, Tarjeta } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { formatearMoneda } from '@/lib/formato';
import { hayErrores, reglas, validar, type Errores, type Regla } from '@/lib/validacion';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { misPagosApi } from '../api';
import type { MetodoPago, Pago } from '../tipos';
import { ResultadoPago } from './ResultadoPago';

interface Formulario extends Record<string, string> {
    modo: 'concepto' | 'matricula';
    metodo_pago_id: string;
    matricula_id: string;
    concepto: string;
    monto: string;
}

const montoValido: Regla = (valor) => {
    if (valor === '') {
        return null;
    }
    if (!/^\d+([.,]\d{1,2})?$/.test(valor)) {
        return 'El monto debe ser un número con hasta 2 decimales.';
    }
    return Number(valor.replace(',', '.')) < 1 ? 'El monto mínimo es Bs 1.' : null;
};

const modos = [
    { valor: 'concepto', texto: 'Otro concepto', icono: 'bi-receipt' },
    { valor: 'matricula', texto: 'Una matrícula', icono: 'bi-person-check' },
] as const;

interface Props {
    metodos: MetodoPago[] | null;
    alPagar: () => void;
    irAMetodos: () => void;
}

export function PestanaPagar({ metodos, alPagar, irAMetodos }: Props) {
    const matriculas = useConsulta('mis-pagos.por-pagar', () => misPagosApi.matriculasPorPagar(), []);
    const predeterminado = metodos?.find((m) => m.predeterminado) ?? metodos?.[0];
    const [datos, setDatos] = useState<Formulario>({ modo: 'concepto', metodo_pago_id: '', matricula_id: '', concepto: '', monto: '' });
    const [errores, setErrores] = useState<Errores<Formulario>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [confirmando, setConfirmando] = useState(false);
    const [enviando, setEnviando] = useState(false);
    const [resultado, setResultado] = useState<Pago | null>(null);

    useEffect(() => {
        if (!datos.metodo_pago_id && predeterminado) {
            setDatos((d) => ({ ...d, metodo_pago_id: String(predeterminado.id) }));
        }
    }, [predeterminado, datos.metodo_pago_id]);

    if (metodos && metodos.length === 0) {
        return (
            <Tarjeta titulo="Realizar un pago">
                <div className="text-center text-secondary py-4">
                    <i className="bi bi-credit-card fs-2 d-block mb-2" aria-hidden />
                    <p className="mb-3">Para pagar primero registra un método de pago.</p>
                    <Boton icono="bi-plus-lg" onClick={irAMetodos}>
                        Registrar método de pago
                    </Boton>
                </div>
            </Tarjeta>
        );
    }

    const matricula = matriculas.datos?.find((m) => String(m.id) === datos.matricula_id);
    const metodo = metodos?.find((m) => String(m.id) === datos.metodo_pago_id);
    const monto = datos.modo === 'matricula' ? (matricula?.precio ?? 0) : Number(datos.monto.replace(',', '.'));
    const concepto = datos.modo === 'matricula' ? `Matrícula: ${matricula?.modulo ?? ''}` : datos.concepto.trim();

    const alRevisar = (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);
        setResultado(null);
        const encontrados = validar(
            datos,
            datos.modo === 'matricula'
                ? { metodo_pago_id: [reglas.requerido('El método de pago')], matricula_id: [reglas.requerido('La matrícula')] }
                : {
                      metodo_pago_id: [reglas.requerido('El método de pago')],
                      concepto: [reglas.requerido('El concepto'), reglas.maximo('El concepto', 150)],
                      monto: [reglas.requerido('El monto'), montoValido],
                  },
        );
        setErrores(encontrados);
        if (!hayErrores(encontrados)) {
            setConfirmando(true);
        }
    };

    const alConfirmar = async () => {
        setEnviando(true);
        try {
            const respuesta = await misPagosApi.pagar({
                metodo_pago_id: Number(datos.metodo_pago_id),
                ...(datos.modo === 'matricula' ? { matricula_id: Number(datos.matricula_id) } : { concepto, monto }),
            });
            setResultado(respuesta.data);
            if (respuesta.data.estado === 'aprobado') {
                setDatos((d) => ({ ...d, matricula_id: '', concepto: '', monto: '' }));
                matriculas.recargar();
            }
            alPagar();
        } catch (error) {
            const delServidor = erroresDeCampo(error);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(error));
            }
        } finally {
            setEnviando(false);
            setConfirmando(false);
        }
    };

    return (
        <div className="row">
            <div className="col-lg-8 col-xxl-7">
                {resultado && <ResultadoPago pago={resultado} />}
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                <Tarjeta titulo="Realizar un pago">
                    <form onSubmit={alRevisar} noValidate>
                        <fieldset className="mb-3">
                            <legend className="form-label">¿Qué quieres pagar?</legend>
                            <div className="d-flex flex-wrap gap-2">
                                {modos.map((modo) => (
                                    <div key={modo.valor}>
                                        <input
                                            type="radio"
                                            className="btn-check"
                                            name="modo-pago"
                                            id={`modo-pago-${modo.valor}`}
                                            autoComplete="off"
                                            checked={datos.modo === modo.valor}
                                            onChange={() => {
                                                setDatos({ ...datos, modo: modo.valor });
                                                setErrores({});
                                            }}
                                        />
                                        <label className="btn btn-outline-secondary btn-sm" htmlFor={`modo-pago-${modo.valor}`}>
                                            <i className={`bi ${modo.icono} me-1`} aria-hidden />
                                            {modo.texto}
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </fieldset>

                        <Selector
                            etiqueta="Método de pago"
                            required
                            vacio="-- Elige un método --"
                            opciones={(metodos ?? []).map((m) => ({ valor: m.id, texto: m.descripcion + (m.predeterminado ? ' (predeterminado)' : '') }))}
                            value={datos.metodo_pago_id}
                            error={errores.metodo_pago_id}
                            onChange={(e) => setDatos({ ...datos, metodo_pago_id: e.target.value })}
                        />

                        {datos.modo === 'matricula' ? (
                            <>
                                <Selector
                                    etiqueta="Matrícula"
                                    required
                                    vacio={matriculas.cargando ? 'Cargando…' : '-- Elige una matrícula --'}
                                    opciones={(matriculas.datos ?? []).map((m) => ({ valor: m.id, texto: `${m.modulo} · ${m.grupo} — ${formatearMoneda(m.precio)}` }))}
                                    value={datos.matricula_id}
                                    error={errores.matricula_id}
                                    onChange={(e) => setDatos({ ...datos, matricula_id: e.target.value })}
                                />
                                {matriculas.datos?.length === 0 && <p className="form-text mt-n2 mb-3">No tienes matrículas pendientes de pago.</p>}
                            </>
                        ) : (
                            <div className="row">
                                <Campo
                                    className="col-md-8 mb-3"
                                    etiqueta="Concepto"
                                    required
                                    maxLength={150}
                                    placeholder="Certificado, material, etc."
                                    value={datos.concepto}
                                    error={errores.concepto}
                                    onChange={(e) => setDatos({ ...datos, concepto: e.target.value })}
                                />
                                <Campo
                                    className="col-md-4 mb-3"
                                    etiqueta="Monto (Bs)"
                                    inputMode="decimal"
                                    required
                                    placeholder="150.00"
                                    value={datos.monto}
                                    error={errores.monto}
                                    onChange={(e) => setDatos({ ...datos, monto: e.target.value })}
                                />
                            </div>
                        )}

                        <div className="d-flex gap-2">
                            <Boton type="submit" icono="bi-arrow-right-circle">
                                Continuar
                            </Boton>
                        </div>
                    </form>
                </Tarjeta>
            </div>

            <Modal
                abierto={confirmando}
                titulo="Confirmar pago"
                alCerrar={() => setConfirmando(false)}
                pie={
                    <>
                        <Boton variante="contorno" onClick={() => setConfirmando(false)} disabled={enviando}>
                            Volver
                        </Boton>
                        <Boton icono="bi-lock" onClick={alConfirmar} cargando={enviando}>
                            Pagar {formatearMoneda(monto || 0)}
                        </Boton>
                    </>
                }
            >
                <dl className="row mb-0">
                    <dt className="col-sm-4 text-secondary">Concepto</dt>
                    <dd className="col-sm-8">{concepto}</dd>
                    <dt className="col-sm-4 text-secondary">Método</dt>
                    <dd className="col-sm-8">{metodo?.descripcion}</dd>
                    <dt className="col-sm-4 text-secondary border-top pt-2">Total</dt>
                    <dd className="col-sm-8 border-top pt-2 mb-0 fs-5 fw-semibold text-unexo">{formatearMoneda(monto || 0)}</dd>
                </dl>
            </Modal>
        </div>
    );
}
