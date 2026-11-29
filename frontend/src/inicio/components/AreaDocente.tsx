import { Link } from 'react-router-dom';
import type { AreaDocente as Datos, GrupoDocente } from '@/inicio/api';

/** Area personal del docente: mismo diseno que dashboard/docente.blade.php. */
export function AreaDocente({ datos }: { datos: Datos }) {
    const secciones: [string, GrupoDocente[]][] = [
        ['Grupos actuales y próximos', datos.grupos_actuales],
        ['Grupos anteriores', datos.grupos_anteriores],
    ];

    return (
        <>
            <div className="encabezado-pagina">
                <div>
                    <div className="antetitulo">Panel del docente</div>
                    <h2 className="text-unexo mb-1">Mis grupos</h2>
                    <p className="text-secondary mb-0">Solo ves los grupos que tienes asignados.</p>
                </div>
            </div>

            {datos.por_calificar.map((pendiente) => (
                <div key={pendiente.id} className="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div>
                        <strong>Tienes notas pendientes:</strong> {pendiente.nombre} ({pendiente.pendientes} alumnos)
                    </div>
                    <Link to={`/grupos/${pendiente.id}/notas`} className="btn btn-sm btn-unexo">
                        <i className="bi bi-pencil-square me-1" />
                        Cargar notas
                    </Link>
                </div>
            ))}

            {datos.grupos_actuales.length === 0 && datos.grupos_anteriores.length === 0 && (
                <div className="card shadow-sm">
                    <div className="card-body text-center text-secondary py-5">Todavía no tienes grupos asignados.</div>
                </div>
            )}

            {secciones
                .filter(([, grupos]) => grupos.length > 0)
                .map(([tituloSeccion, grupos]) => (
                    <div key={tituloSeccion}>
                        <h5 className="mt-4 mb-3">{tituloSeccion}</h5>
                        <div className="row g-3">
                            {grupos.map((grupo) => (
                                <div key={grupo.id} className="col-md-6 col-xl-4">
                                    <div className="card shadow-sm h-100">
                                        <div className="card-header bg-white d-flex justify-content-between align-items-center">
                                            <span className="fw-semibold">{grupo.nombre}</span>
                                            <span className={`badge text-bg-${grupo.estado.color}`}>{grupo.estado.etiqueta}</span>
                                        </div>
                                        <div className="card-body">
                                            <dl className="row mb-0 small">
                                                <dt className="col-5 text-secondary">Módulo</dt>
                                                <dd className="col-7">
                                                    {grupo.modulo} ({grupo.horas}h)
                                                </dd>

                                                <dt className="col-5 text-secondary">Cohorte</dt>
                                                <dd className="col-7">{grupo.cohorte ?? 'Módulo suelto'}</dd>

                                                <dt className="col-5 text-secondary">Fechas</dt>
                                                <dd className="col-7">{grupo.fechas}</dd>

                                                <dt className="col-5 text-secondary">Horario</dt>
                                                <dd className="col-7">{grupo.horario || '--'}</dd>

                                                <dt className="col-5 text-secondary">Inscritos</dt>
                                                <dd className="col-7">{grupo.inscritos}</dd>
                                            </dl>

                                            {/* RN 3.9: el docente del grupo si puede ver el enlace. */}
                                            {grupo.enlace_meet && (
                                                <a
                                                    href={grupo.enlace_meet}
                                                    target="_blank"
                                                    rel="noopener"
                                                    className={`btn btn-sm ${grupo.en_curso ? 'btn-unexo' : 'btn-outline-secondary'} w-100 mt-3`}
                                                >
                                                    <i className="bi bi-camera-video me-1" />
                                                    Entrar a la clase (Meet)
                                                </a>
                                            )}

                                            <div className="d-flex gap-2 mt-2">
                                                <Link to={`/grupos/${grupo.id}`} className="btn btn-sm btn-outline-secondary flex-fill">
                                                    Ver alumnos
                                                </Link>
                                                {grupo.admite_notas && (
                                                    <Link to={`/grupos/${grupo.id}/notas`} className="btn btn-sm btn-outline-primary flex-fill">
                                                        Cargar notas
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
        </>
    );
}
