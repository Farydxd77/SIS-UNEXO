import { Link } from 'react-router-dom';
import type { CohorteEstudiante } from '@/inicio/api';

/** Una cohorte vista por el estudiante (dashboard/cohorte-estudiante.blade.php). */
export function CohorteDelEstudiante({ cohorte }: { cohorte: CohorteEstudiante }) {
    return (
        <div className="card shadow-sm mb-3">
            <div className="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <div className="fw-semibold">{cohorte.programa}</div>
                    <div className="small text-secondary">
                        {cohorte.nombre} &middot; desde {cohorte.fecha_inicio}
                    </div>
                </div>
                <span className={`badge text-bg-${cohorte.estado.color}`}>{cohorte.estado.etiqueta}</span>
            </div>
            <div className="card-body">
                <div className="d-flex justify-content-between small mb-1">
                    <span>Avance del programa</span>
                    <span className="fw-semibold">
                        {cohorte.aprobados} de {cohorte.total} módulo(s) aprobado(s)
                    </span>
                </div>
                <div className="progress mb-4" role="progressbar" style={{ height: '.6rem' }}>
                    <div className="progress-bar bg-success" style={{ width: `${cohorte.porcentaje}%` }} />
                </div>

                <ul className="list-unstyled linea-tiempo mb-0">
                    {cohorte.grupos.map((grupo) => (
                        <li key={grupo.id} className={`${grupo.paso} pb-3`}>
                            <div className="d-flex flex-wrap justify-content-between gap-2">
                                <div>
                                    {/* GrupoPolicy solo deja ver el detalle con matricula vigente. */}
                                    {grupo.vigente ? (
                                        <Link to={`/grupos/${grupo.id}`} className="fw-semibold text-decoration-none">
                                            {grupo.modulo}
                                        </Link>
                                    ) : (
                                        <span className="fw-semibold">{grupo.modulo}</span>
                                    )}
                                    <div className="small text-secondary">
                                        {grupo.fechas}
                                        {grupo.horario && <> &middot; {grupo.horario}</>}
                                    </div>
                                </div>
                                <div className="text-end">
                                    {grupo.resultado ? (
                                        <>
                                            <span className="fw-semibold me-1">{grupo.nota_final}</span>
                                            <span className={`badge text-bg-${grupo.resultado.color}`}>{grupo.resultado.etiqueta}</span>
                                        </>
                                    ) : grupo.estado ? (
                                        <>
                                            <span className={`badge text-bg-${grupo.estado.color}`}>{grupo.estado.etiqueta}</span>
                                            {/* RN 3.9: el enlace solo con matricula ACTIVA. */}
                                            {grupo.enlace_meet && (
                                                <a href={grupo.enlace_meet} target="_blank" rel="noopener" className="btn btn-sm btn-unexo ms-1">
                                                    Entrar
                                                </a>
                                            )}
                                        </>
                                    ) : (
                                        <span className="badge text-bg-light border">Sin inscribir</span>
                                    )}
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
