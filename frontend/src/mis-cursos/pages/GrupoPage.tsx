import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { AccionesMatricula } from '@/matriculas/components/AccionesMatricula';
import { cursosApi, fechaDmy, mensajeDelServidor } from '@/mis-cursos/api';
import type { EstadoFlash } from '@/shared/components/MensajesFlash';
import { useConsulta } from '@/shared/hooks/useConsulta';

/** Detalle de un grupo (grupos/show): informacion, estado, alumnos o temario segun GrupoPolicy. */
export function GrupoPage() {
    const { id = '' } = useParams();
    const navegar = useNavigate();
    const ubicacion = useLocation();
    const [enviando, setEnviando] = useState(false);
    const { datos: grupo, cargando, error, recargar } = useConsulta('mis-cursos.grupo', () => cursosApi.grupo(id), [id]);

    /** Como el redirect()->back()->with('exito', ...) de la vista original. */
    const avisar = (flash: EstadoFlash) => {
        navegar(ubicacion.pathname, { replace: true, state: flash });
        recargar();
    };

    const cambiarEstado = async (estado: string) => {
        setEnviando(true);
        try {
            avisar({ exito: await cursosApi.cambiarEstadoGrupo(Number(id), estado) });
        } catch (e) {
            avisar({ error: mensajeDelServidor(e) });
        } finally {
            setEnviando(false);
        }
    };

    const eliminar = async () => {
        setEnviando(true);
        try {
            navegar('/grupos', { state: { exito: await cursosApi.eliminarGrupo(Number(id)) } });
        } catch (e) {
            avisar({ error: mensajeDelServidor(e) });
            setEnviando(false);
        }
    };

    if (cargando && !grupo) {
        return <Cargando />;
    }

    if (error || !grupo) {
        return <Alerta tipo="peligro">{error ?? 'No encontramos el grupo.'}</Alerta>;
    }

    const { admin } = grupo;

    return (
        <>
            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-start mb-3">
                <div>
                    <h2 className="text-unexo mb-0">{grupo.nombre}</h2>
                    <span className={`badge text-bg-${grupo.estado_color}`}>{grupo.estado_etiqueta}</span>
                    <span className="text-secondary ms-2">{grupo.cohorte ?? 'Módulo suelto'}</span>
                </div>
                <div className="d-flex flex-wrap gap-2">
                    {grupo.puede_registrar_notas && (
                        <Link to={`/grupos/${grupo.id}/notas`} className="btn btn-unexo">
                            Registrar notas
                        </Link>
                    )}
                    {admin ? (
                        <>
                            {admin.admite_inscripciones && (
                                <Link to={`/matriculas/nueva?grupo=${grupo.id}`} className="btn btn-outline-success">
                                    Inscribir alumno
                                </Link>
                            )}
                            <Link to={`/grupos/${grupo.id}/editar`} className="btn btn-outline-primary">
                                Editar
                            </Link>
                            <Link to="/grupos" className="btn btn-outline-secondary">
                                Volver
                            </Link>
                        </>
                    ) : (
                        <Link to="/" className="btn btn-outline-secondary">
                            Volver
                        </Link>
                    )}
                </div>
            </div>

            <div className="row g-3">
                <div className="col-lg-5">
                    <div className="card shadow-sm mb-3">
                        <div className="card-header bg-white fw-semibold">Información</div>
                        <div className="card-body">
                            <dl className="row mb-0 small">
                                <dt className="col-5 text-secondary">Módulo</dt>
                                <dd className="col-7">
                                    {grupo.modulo.nombre} ({grupo.modulo.horas}h)
                                </dd>

                                <dt className="col-5 text-secondary">Docente</dt>
                                <dd className="col-7">{grupo.docente ?? 'Sin asignar'}</dd>

                                <dt className="col-5 text-secondary">Fechas</dt>
                                <dd className="col-7">
                                    {fechaDmy(grupo.fecha_inicio)} al {fechaDmy(grupo.fecha_fin)}
                                </dd>

                                <dt className="col-5 text-secondary">Horario</dt>
                                <dd className="col-7">
                                    {grupo.horarios.length === 0
                                        ? 'Sin horario'
                                        : grupo.horarios.map((horario) => (
                                              <div key={`${horario.dia}-${horario.hora_inicio}`}>
                                                  {horario.dia} {horario.hora_inicio} - {horario.hora_fin}
                                              </div>
                                          ))}
                                </dd>

                                <dt className="col-5 text-secondary">Inscritos</dt>
                                <dd className="col-7">
                                    <span className={`badge text-bg-${grupo.alcanzo_cupo_minimo ? 'success' : 'warning'}`}>{grupo.indicador_cupo}</span>
                                    {grupo.cupo_maximo ? <span className="text-secondary"> (max. {grupo.cupo_maximo})</span> : null}
                                </dd>

                                <dt className="col-5 text-secondary">Requisitos</dt>
                                <dd className="col-7">{grupo.modulo.requisitos || 'Ninguno'}</dd>

                                <dt className="col-5 text-secondary">Enlace de Meet</dt>
                                <dd className="col-7">
                                    {/* RN 3.9: solo docente del grupo, admin y alumnos con matricula activa. */}
                                    {grupo.puede_ver_meet && grupo.enlace_meet ? (
                                        <a href={grupo.enlace_meet} target="_blank" rel="noopener" className="text-break">
                                            {grupo.enlace_meet}
                                        </a>
                                    ) : grupo.puede_ver_meet ? (
                                        <span className="text-secondary">Sin registrar</span>
                                    ) : (
                                        <span className="text-secondary">Disponible con tu matrícula activa</span>
                                    )}
                                </dd>
                            </dl>
                        </div>
                    </div>

                    {admin && (
                        <>
                            <div className="card shadow-sm mb-3">
                                <div className="card-header bg-white fw-semibold">Estado del grupo</div>
                                <div className="card-body">
                                    {admin.transiciones.length === 0 ? (
                                        <span className="text-secondary small">No hay transiciones disponibles.</span>
                                    ) : (
                                        admin.transiciones.map((destino) => (
                                            <span key={destino.valor} className="d-inline">
                                                <button type="button" className={`btn btn-sm btn-outline-${destino.color} mb-1`} disabled={enviando} onClick={() => void cambiarEstado(destino.valor)}>
                                                    Pasar a {destino.etiqueta}
                                                </button>{' '}
                                            </span>
                                        ))
                                    )}

                                    {admin.faltantes_para_habilitar.length > 0 && (
                                        <p className="small text-secondary mt-2 mb-0">Para habilitar: {admin.faltantes_para_habilitar.join('; ')}.</p>
                                    )}
                                </div>
                            </div>

                            {admin.puede_eliminarse && (
                                <button type="button" className="btn btn-sm btn-outline-danger w-100" disabled={enviando} onClick={() => void eliminar()}>
                                    Eliminar grupo (sin inscritos)
                                </button>
                            )}
                        </>
                    )}
                </div>

                <div className="col-lg-7">
                    {grupo.puede_ver_alumnos ? (
                        <div className="card shadow-sm">
                            <div className="card-header bg-white fw-semibold">Alumnos ({grupo.alumnos.length})</div>
                            <div className="table-responsive">
                                <table className="table tabla-compacta align-middle mb-0">
                                    <thead className="table-light">
                                        <tr>
                                            <th>Alumno</th>
                                            <th>Estado</th>
                                            <th className="text-end">Nota</th>
                                            {admin && <th className="text-end">Acciones</th>}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {grupo.alumnos.map((alumno) => (
                                            <tr key={alumno.matricula_id}>
                                                <td>
                                                    <div className="fw-semibold">{alumno.nombre_completo}</div>
                                                    <div className="small text-secondary">
                                                        {alumno.documento} &middot; {alumno.origen_etiqueta}
                                                    </div>
                                                    {alumno.motivo_retiro && <div className="small text-secondary">Motivo: {alumno.motivo_retiro}</div>}
                                                </td>
                                                <td>
                                                    <span className={`badge text-bg-${alumno.estado_color}`}>{alumno.estado_etiqueta}</span>
                                                </td>
                                                <td className="text-end">
                                                    {alumno.nota_final ?? '--'}{' '}
                                                    {alumno.resultado && <span className={`badge text-bg-${alumno.resultado_color}`}>{alumno.resultado_etiqueta}</span>}
                                                </td>
                                                {admin && (
                                                    <td className="text-end">
                                                        <AccionesMatricula matriculaId={alumno.matricula_id} acciones={alumno.acciones} alternativas={admin.alternativas} alTerminar={avisar} />
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                        {grupo.alumnos.length === 0 && (
                                            <tr>
                                                <td colSpan={4} className="text-center text-secondary py-4">
                                                    Todavía no hay alumnos inscritos.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        <div className="card shadow-sm">
                            <div className="card-body">
                                <h6 className="text-unexo">Temario</h6>
                                <p className="mb-0" style={{ whiteSpace: 'pre-line' }}>
                                    {grupo.modulo.temario || 'Sin temario registrado.'}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
