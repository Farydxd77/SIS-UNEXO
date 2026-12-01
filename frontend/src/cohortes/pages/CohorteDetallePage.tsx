import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { cohortesApi } from '@/cohortes/api';
import { InsigniaEstado } from '@/cohortes/components/InsigniaEstado';
import { fechaCorta } from '@/cohortes/horarios';
import type { EstadoCohorte } from '@/cohortes/tipos';
import { mensajeDeRegla } from '@/cohortes/errores';
import { useConsulta } from '@/shared/hooks/useConsulta';

/** Detalle de la cohorte, como cohortes/show.blade.php: linea de tiempo de grupos. */
export function CohorteDetallePage() {
    const id = Number(useParams().id);
    const navegar = useNavigate();
    const { pathname } = useLocation();
    const [enviando, setEnviando] = useState(false);
    const { datos, cargando, error, recargar } = useConsulta('cohortes.detalle', () => cohortesApi.obtener(id), [id]);

    if (cargando && !datos) {
        return <Cargando />;
    }
    if (error || !datos) {
        return <Alerta tipo="peligro">{error ?? 'No encontramos la cohorte.'}</Alerta>;
    }

    const cohorte = datos.data;
    const grupos = cohorte.grupos ?? [];
    const { grupos_listos: gruposListos, total_inscritos: totalInscritos } = datos.resumen;
    const totalGrupos = grupos.length;

    /** Muestra el mensaje como flash en esta misma pagina (como back()->with()). */
    const avisar = (estado: { exito?: string; error?: string }) => navegar(pathname, { replace: true, state: estado });

    const cambiarEstado = async (evento: FormEvent, destino: EstadoCohorte) => {
        evento.preventDefault();
        setEnviando(true);
        try {
            avisar({ exito: (await cohortesApi.cambiarEstado(cohorte.id, destino)).mensaje });
            recargar();
        } catch (e) {
            avisar({ error: mensajeDeRegla(e) });
        } finally {
            setEnviando(false);
        }
    };

    const eliminar = async (evento: FormEvent) => {
        evento.preventDefault();
        setEnviando(true);
        try {
            const respuesta = await cohortesApi.eliminar(cohorte.id);
            navegar('/cohortes', { state: { exito: respuesta.mensaje } });
        } catch (e) {
            avisar({ error: mensajeDeRegla(e) });
            setEnviando(false);
        }
    };

    return (
        <>
            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-start mb-3">
                <div>
                    <h2 className="text-unexo mb-0">{cohorte.nombre}</h2>
                    <InsigniaEstado color={cohorte.estado_color} etiqueta={cohorte.estado_etiqueta} />
                    <span className="text-secondary ms-2">
                        {cohorte.programa && <Link to={`/programas/${cohorte.programa.id}`}>{cohorte.programa.codigo}</Link>} · {fechaCorta(cohorte.fecha_inicio)}
                        {cohorte.fecha_fin && ` al ${fechaCorta(cohorte.fecha_fin)}`}
                    </span>
                </div>
                <div className="d-flex flex-wrap gap-2">
                    <Link to={`/cohortes/${cohorte.id}/asignar`} className="btn btn-primary">
                        <i className="bi bi-person-video3 me-1"></i>Asignar docentes y Meet
                    </Link>
                    <Link to={`/matriculas/nueva?cohorte=${cohorte.id}`} className="btn btn-outline-success">
                        Inscribir alumno
                    </Link>
                    <Link to={`/cohortes/${cohorte.id}/editar`} className="btn btn-outline-primary">
                        Editar
                    </Link>
                    <Link to="/cohortes" className="btn btn-outline-secondary">
                        Volver
                    </Link>
                </div>
            </div>

            {/* Que sigue en esta cohorte, con el boton para hacerlo. */}
            {!cohorte.historico &&
                (gruposListos < totalGrupos ? (
                    <div className="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div>
                            <strong>Siguiente paso: asignar docentes y horarios.</strong> {gruposListos} de {totalGrupos} grupos están listos. Se completan todos en una
                            sola pantalla.
                        </div>
                        <Link to={`/cohortes/${cohorte.id}/asignar`} className="btn btn-sm btn-unexo">
                            <i className="bi bi-person-video3 me-1"></i>Asignar ahora
                        </Link>
                    </div>
                ) : cohorte.estado === 'planificado' ? (
                    <div className="alert alert-info">
                        <strong>Siguiente paso: pasarla a &quot;En convocatoria&quot;.</strong> Todos los grupos tienen docente y horario. Usa el botón de &quot;Estado de la
                        cohorte&quot;, a la derecha, para empezar a inscribir.
                    </div>
                ) : (
                    <div className="alert alert-success d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div>
                            <strong>Lista para inscribir.</strong> Los alumnos que inscribas entran a todos los módulos de esta cohorte.
                        </div>
                        <Link to={`/matriculas/nueva?cohorte=${cohorte.id}`} className="btn btn-sm btn-success">
                            <i className="bi bi-person-plus me-1"></i>Inscribir alumno
                        </Link>
                    </div>
                ))}

            <div className="row g-3">
                <div className="col-lg-8">
                    <div className="card shadow-sm">
                        <div className="card-header bg-white fw-semibold d-flex justify-content-between">
                            <span>Línea de tiempo de grupos</span>
                            <span className={`badge text-bg-${gruposListos === totalGrupos ? 'success' : 'warning'}`}>
                                {gruposListos} de {totalGrupos} con docente y horario
                            </span>
                        </div>
                        <div className="card-body">
                            <ol className="linea-tiempo list-unstyled mb-0">
                                {grupos.map((grupo) => (
                                    <li key={grupo.id} className="pb-3">
                                        <div className="d-flex flex-wrap justify-content-between gap-2">
                                            <Link to={`/grupos/${grupo.id}`} className="fw-semibold">
                                                {grupo.nombre}
                                            </Link>
                                            <InsigniaEstado color={grupo.estado_color} etiqueta={grupo.estado_etiqueta} />
                                        </div>
                                        <div className="small text-secondary">
                                            {fechaCorta(grupo.fecha_inicio)} al {fechaCorta(grupo.fecha_fin)} · {grupo.docente?.nombre_completo ?? 'sin docente'} ·{' '}
                                            {grupo.resumen_horario || 'sin horario'}
                                        </div>
                                        <div className="small">
                                            Inscritos:{' '}
                                            <span className={`badge text-bg-${(grupo.inscritos ?? 0) >= grupo.cupo_minimo ? 'success' : 'light border'}`}>
                                                {grupo.inscritos ?? 0} / {grupo.cupo_minimo}
                                            </span>
                                            <Link to={`/grupos/${grupo.id}/editar?volver=cohorte`} className="ms-2">
                                                Editar este grupo
                                            </Link>
                                        </div>
                                    </li>
                                ))}
                                {grupos.length === 0 && <li className="text-secondary">Esta cohorte no tiene grupos.</li>}
                            </ol>
                        </div>
                    </div>
                </div>

                <div className="col-lg-4">
                    <div className="card shadow-sm mb-3">
                        <div className="card-body">
                            <div className="text-secondary small">Inscripciones vigentes (todos los grupos)</div>
                            <div className="fs-3 fw-bold">{totalInscritos}</div>
                        </div>
                    </div>

                    <div className="card shadow-sm mb-3">
                        <div className="card-header bg-white fw-semibold">Estado de la cohorte</div>
                        <div className="card-body">
                            {cohorte.transiciones.map((destino) => (
                                <form key={destino.valor} onSubmit={(e) => cambiarEstado(e, destino.valor)} className="d-inline">
                                    <button type="submit" className={`btn btn-sm btn-outline-${destino.color} mb-1`} disabled={enviando}>
                                        Pasar a {destino.etiqueta}
                                    </button>{' '}
                                </form>
                            ))}
                            {cohorte.transiciones.length === 0 && <span className="text-secondary small">No hay transiciones disponibles.</span>}
                            <p className="small text-secondary mt-2 mb-0">Cancelar la cohorte cancela sus grupos pendientes y anula sus matrículas.</p>
                        </div>
                    </div>

                    <div className="card shadow-sm border-danger-subtle">
                        <div className="card-body">
                            <form onSubmit={eliminar}>
                                <button type="submit" className="btn btn-sm btn-outline-danger w-100" disabled={enviando}>
                                    Eliminar cohorte
                                </button>
                            </form>
                            <p className="small text-secondary mt-2 mb-0">Solo si se creo por error: sin inscritos y con todos sus grupos planificados.</p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
