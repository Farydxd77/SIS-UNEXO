import { isAxiosError } from 'axios';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Cargando } from '@/components';
import { mensajeDeError } from '@/lib/errores';
import { inscripcionApi } from '@/oferta/api';

/**
 * Pagina a la que vuelve Stripe tras pagar: confirma el cobro con la API
 * (que verifica la sesion en Stripe) y recien ahi queda la matricula.
 */
export function ResultadoInscripcionPage() {
    const [consulta] = useSearchParams();
    const sesion = consulta.get('session_id');
    const [estado, setEstado] = useState<'confirmando' | 'ok' | 'error'>(sesion ? 'confirmando' : 'error');
    const [mensaje, setMensaje] = useState(sesion ? '' : 'No llegó la información del pago desde Stripe.');
    const enviado = useRef(false);

    useEffect(() => {
        if (!sesion || enviado.current) {
            return;
        }
        enviado.current = true;

        inscripcionApi
            .confirmar(sesion)
            .then((resultado) => {
                setEstado('ok');
                setMensaje(resultado.message ?? 'Inscripción confirmada.');
            })
            .catch((e) => {
                setEstado('error');
                setMensaje(isAxiosError(e) && typeof e.response?.data?.message === 'string' ? e.response.data.message : mensajeDeError(e));
            });
    }, [sesion]);

    if (estado === 'confirmando') {
        return <Cargando texto="Confirmando tu pago con Stripe…" />;
    }

    return (
        <div className="row justify-content-center">
            <div className="col-lg-7">
                <div className="card text-center">
                    <div className="card-body py-5">
                        <i className={`bi ${estado === 'ok' ? 'bi-check-circle-fill text-success' : 'bi-x-circle-fill text-danger'} display-4`} aria-hidden />
                        <h2 className="mt-3">{estado === 'ok' ? '¡Inscripción confirmada!' : 'No se completó la inscripción'}</h2>
                        <p className="text-secondary mb-4">{mensaje}</p>
                        <div className="d-flex flex-wrap justify-content-center gap-2">
                            {estado === 'ok' ? (
                                <>
                                    <Link to="/mis-cursos" className="btn btn-primary">
                                        <i className="bi bi-journal-text me-1" />
                                        Ir a mis cursos
                                    </Link>
                                    <Link to="/pagos" className="btn btn-outline-secondary">
                                        Ver mis pagos
                                    </Link>
                                </>
                            ) : (
                                <Link to="/oferta" className="btn btn-primary">
                                    Volver a la oferta
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
