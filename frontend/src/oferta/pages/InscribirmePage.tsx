import { isAxiosError } from 'axios';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { fechaDmy } from '@/mis-cursos/api';
import { inscripcionApi, ofertaApi } from '@/oferta/api';
import { misPagosApi } from '@/pagos/api';
import { useConsulta } from '@/shared/hooks/useConsulta';

/** Mensaje de la API (reglas de negocio llegan como 422 con { message }). */
function mensajeDeLaApi(error: unknown): string {
    if (isAxiosError(error) && typeof error.response?.data?.message === 'string' && error.response.status === 422) {
        const campos = Object.values(erroresDeCampo(error));
        return campos[0] ?? error.response.data.message;
    }

    return mensajeDeError(error);
}

function bolivianos(monto: number): string {
    return monto.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Inscripcion en linea (al contado): el estudiante confirma el curso, elige
 * la cohorte o el grupo y paga. Con Stripe se le redirige a Stripe Checkout.
 */
export function InscribirmePage() {
    const [consulta] = useSearchParams();
    const navegar = useNavigate();
    const tipo = consulta.get('tipo') === 'modulo' ? 'modulo' : 'programa';
    const id = Number(consulta.get('id'));

    const { datos, cargando, error } = useConsulta('oferta.inscribirme', 
        async () => {
            const [oferta, pasarela] = await Promise.all([ofertaApi.obtener(), inscripcionApi.pasarela()]);
            const metodos = pasarela === 'simulada' ? (await misPagosApi.metodos()).filter((m) => m.activo) : [];
            return { oferta, pasarela, metodos };
        },
        [],
    );

    const programa = tipo === 'programa' ? datos?.oferta.programas.find((p) => p.id === id) : undefined;
    const modulo = tipo === 'modulo' ? datos?.oferta.modulos.find((m) => m.id === id) : undefined;
    const opciones = programa
        ? programa.cohortes.map((c) => ({ id: c.id, texto: `${c.nombre} · inicia ${fechaDmy(c.fecha_inicio)}` }))
        : (modulo?.grupos ?? []).map((g) => ({ id: g.id, texto: `Desde ${fechaDmy(g.fecha_inicio)} · ${g.horario || 'Horario por definir'}` }));

    const [eleccion, setEleccion] = useState<number | null>(null);
    const [metodo, setMetodo] = useState<number | null>(null);
    const [aviso, setAviso] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        setEleccion((actual) => actual ?? opciones[0]?.id ?? null);
    }, [opciones.length]);

    useEffect(() => {
        const predeterminado = datos?.metodos.find((m) => m.predeterminado) ?? datos?.metodos[0];
        setMetodo((actual) => actual ?? predeterminado?.id ?? null);
    }, [datos]);

    if (cargando) {
        return <Cargando />;
    }

    if (error || !datos) {
        return <Alerta tipo="peligro">{error ?? 'No se pudo cargar la oferta.'}</Alerta>;
    }

    if (!programa && !modulo) {
        return (
            <Alerta tipo="aviso">
                Ese curso ya no tiene inscripciones abiertas. <Link to="/oferta">Volver a la oferta</Link>
            </Alerta>
        );
    }

    const nombre = programa?.nombre ?? modulo!.nombre;
    const precio = programa?.precio_contado ?? modulo!.precio;
    const esStripe = datos.pasarela === 'stripe';

    const alPagar = async (evento: FormEvent) => {
        evento.preventDefault();
        setAviso(null);

        // Validacion en el cliente.
        if (!eleccion) {
            setAviso(programa ? 'Elige la cohorte en la que te inscribes.' : 'Elige el grupo en el que te inscribes.');
            return;
        }
        if (!esStripe && !metodo) {
            setAviso('Elige con qué método de pago vas a pagar.');
            return;
        }

        setEnviando(true);
        try {
            const resultado = await inscripcionApi.iniciar({
                tipo: programa ? 'cohorte' : 'grupo',
                id: eleccion,
                ...(esStripe ? {} : { metodo_pago_id: metodo! }),
            });

            if (resultado.url) {
                // Stripe Checkout: el pago se hace en la pagina segura de Stripe.
                window.location.assign(resultado.url);
                return;
            }

            navegar('/mis-cursos', { state: { exito: resultado.message } });
        } catch (e) {
            setAviso(mensajeDeLaApi(e));
            setEnviando(false);
        }
    };

    return (
        <div className="row justify-content-center">
            <div className="col-lg-8 col-xl-7">
                <div className="mb-3">
                    <h2 className="text-unexo mb-1">Inscribirme</h2>
                    <p className="text-secondary mb-0">Confirma el curso y paga al contado para quedar inscrito al instante.</p>
                </div>

                {aviso && <Alerta tipo="peligro">{aviso}</Alerta>}

                <form className="card" onSubmit={alPagar} noValidate>
                    <div className="card-body">
                        <div className="curso-categoria mb-1">{programa ? `Programa · ${programa.modulos.length} módulos · ${programa.horas} h` : `Módulo · ${modulo!.codigo} · ${modulo!.horas} h`}</div>
                        <h4 className="mb-3">{nombre}</h4>

                        <fieldset className="mb-3">
                            <legend className="form-label fs-6">{programa ? 'Cohorte' : 'Grupo'} <span className="text-danger">*</span></legend>
                            {opciones.map((opcion) => (
                                <div key={opcion.id} className="form-check">
                                    <input className="form-check-input" type="radio" name="eleccion" id={`eleccion-${opcion.id}`} checked={eleccion === opcion.id} onChange={() => setEleccion(opcion.id)} />
                                    <label className="form-check-label" htmlFor={`eleccion-${opcion.id}`}>
                                        {opcion.texto}
                                    </label>
                                </div>
                            ))}
                        </fieldset>

                        {!esStripe && (
                            <div className="mb-3">
                                <label htmlFor="metodo" className="form-label">
                                    Método de pago <span className="text-danger">*</span>
                                </label>
                                {datos.metodos.length === 0 ? (
                                    <div className="alert alert-warning mb-0">
                                        No tienes métodos de pago registrados. <Link to="/pagos">Registra una tarjeta en Mis pagos</Link> y vuelve aquí.
                                    </div>
                                ) : (
                                    <select id="metodo" className="form-select" value={metodo ?? ''} onChange={(e) => setMetodo(Number(e.target.value))}>
                                        {datos.metodos.map((m) => (
                                            <option key={m.id} value={m.id}>
                                                {m.descripcion}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>
                        )}

                        <dl className="row mb-0 border-top pt-3">
                            <dt className="col-6 text-secondary fw-normal">Forma de pago</dt>
                            <dd className="col-6 text-end">Al contado</dd>
                            <dt className="col-6 text-secondary fw-normal">Pasarela</dt>
                            <dd className="col-6 text-end">
                                {esStripe ? (
                                    <>
                                        <i className="bi bi-stripe me-1" />
                                        Stripe (modo de prueba)
                                    </>
                                ) : (
                                    'Pasarela de prueba UNEXO'
                                )}
                            </dd>
                            <dt className="col-6 h5 mb-0">Total</dt>
                            <dd className="col-6 text-end h5 mb-0 text-unexo">Bs {bolivianos(precio)}</dd>
                        </dl>
                    </div>
                    <div className="card-footer bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <Link to="/oferta" className="btn btn-outline-secondary">
                            Volver a la oferta
                        </Link>
                        <button type="submit" className="btn btn-primary" disabled={enviando || (!esStripe && datos.metodos.length === 0)}>
                            {enviando ? <span className="spinner-border spinner-border-sm me-1" aria-hidden /> : <i className="bi bi-lock-fill me-1" />}
                            {esStripe ? 'Pagar con Stripe' : 'Pagar'} Bs {bolivianos(precio)}
                        </button>
                    </div>
                </form>

                {esStripe && (
                    <p className="small text-secondary mt-3">
                        <i className="bi bi-info-circle me-1" />
                        Serás llevado a la página segura de Stripe. Modo de prueba: usa la tarjeta <span className="font-monospace">4242 4242 4242 4242</span>, cualquier fecha futura y cualquier CVC.
                    </p>
                )}
            </div>
        </div>
    );
}
