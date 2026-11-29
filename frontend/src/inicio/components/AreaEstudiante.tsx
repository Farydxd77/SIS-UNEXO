import { Link } from 'react-router-dom';
import type { AreaEstudiante as Datos } from '@/inicio/api';
import { CohorteDelEstudiante } from './CohorteDelEstudiante';
import { CursoImagen } from './CursoImagen';
import { CursoTarjeta } from './CursoTarjeta';

const DIAS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa', 'Do'];

/** Area personal del estudiante: mismo diseno que dashboard/estudiante.blade.php. */
export function AreaEstudiante({ datos }: { datos: Datos }) {
    const { calendario } = datos;
    const celdas: (number | null)[] = [...Array<null>(calendario.huecos).fill(null), ...Array.from({ length: calendario.dias_en_mes }, (_, i) => i + 1)];
    const semanas: (number | null)[][] = [];
    for (let i = 0; i < celdas.length; i += 7) {
        const semana = celdas.slice(i, i + 7);
        semanas.push([...semana, ...Array<null>(7 - semana.length).fill(null)]);
    }

    return (
        <>
            <div className="encabezado-pagina">
                <div>
                    <div className="antetitulo">Mi espacio</div>
                    <h2 className="text-unexo mb-1">Área personal</h2>
                    <p className="text-secondary mb-0">
                        Mi avance académico &middot; {datos.total_matriculas} matrícula(s) &middot; {datos.aprobadas} módulo(s) aprobado(s)
                    </p>
                </div>
            </div>

            <div className="row g-4">
                <div className="col-xl-8">
                    {/* Como "Cursos accedidos recientemente" de Moodle. */}
                    <section className="card mb-4">
                        <div className="card-body">
                            <div className="d-flex justify-content-between align-items-baseline mb-3">
                                <h5 className="mb-0">Mis cursos actuales</h5>
                                <Link to="/mis-cursos" className="small">
                                    Ver todos mis cursos
                                </Link>
                            </div>
                            <div className="row g-3">
                                {datos.en_curso.map((curso) => (
                                    <div key={curso.grupo_id} className="col-sm-6 col-lg-4">
                                        <CursoTarjeta
                                            semilla={curso.modulo_id}
                                            categoria={curso.categoria}
                                            nombre={curso.nombre}
                                            url={`/grupos/${curso.grupo_id}`}
                                            progreso={curso.progreso}
                                            menu={
                                                <>
                                                    <li>
                                                        <Link className="dropdown-item" to={`/grupos/${curso.grupo_id}`}>
                                                            <i className="bi bi-box-arrow-in-right me-2" />
                                                            Ir al curso
                                                        </Link>
                                                    </li>
                                                    {curso.enlace_meet && (
                                                        <li>
                                                            <a className="dropdown-item" href={curso.enlace_meet} target="_blank" rel="noopener">
                                                                <i className="bi bi-camera-video me-2" />
                                                                Entrar a clase (Meet)
                                                            </a>
                                                        </li>
                                                    )}
                                                </>
                                            }
                                        >
                                            <i className="bi bi-person me-1" />
                                            {curso.docente ?? 'Docente por asignar'}
                                        </CursoTarjeta>
                                    </div>
                                ))}
                                {datos.en_curso.length === 0 && (
                                    <div className="col-12 text-center text-secondary py-4">
                                        <i className="bi bi-journal-x fs-2 d-block mb-2" />
                                        No tienes módulos en curso.
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* Bloque "Linea de tiempo" de Moodle: las proximas clases en vivo. */}
                    <section className="card mb-4">
                        <div className="card-body">
                            <h5 className="mb-3">Línea de tiempo</h5>
                            {datos.linea_tiempo.map((dia) => (
                                <div key={dia.dia}>
                                    <div className="small fw-bold text-secondary text-uppercase mt-3 mb-2" style={{ letterSpacing: '.04em' }}>
                                        {dia.dia}
                                    </div>
                                    {dia.sesiones.map((sesion, indice) => (
                                        <div key={indice} className="d-flex align-items-center gap-3 py-2 border-bottom">
                                            <span className="text-secondary small text-nowrap" style={{ width: 90 }}>
                                                {sesion.hora}
                                            </span>
                                            <span
                                                className="d-inline-flex align-items-center justify-content-center rounded-2 flex-shrink-0"
                                                style={{ width: 34, height: 34, background: 'var(--crema)', color: 'var(--naranja-oscuro)' }}
                                            >
                                                <i className="bi bi-camera-video" />
                                            </span>
                                            <div className="flex-grow-1 min-w-0">
                                                <div className="fw-semibold text-truncate">Clase en vivo</div>
                                                <div className="small text-secondary text-truncate">{sesion.modulo}</div>
                                            </div>
                                            {sesion.enlace_meet && (
                                                <a href={sesion.enlace_meet} target="_blank" rel="noopener" className="btn btn-sm btn-outline-primary">
                                                    Entrar
                                                </a>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ))}
                            {datos.linea_tiempo.length === 0 && (
                                <div className="text-center text-secondary py-4">
                                    <i className="bi bi-calendar2-x fs-2 d-block mb-2" />
                                    No hay clases en los próximos 14 días.
                                </div>
                            )}
                        </div>
                    </section>

                    {datos.cohortes_actuales.length > 0 && (
                        <>
                            <h5 className="mt-2 mb-3">Mis programas</h5>
                            {datos.cohortes_actuales.map((cohorte) => (
                                <CohorteDelEstudiante key={cohorte.id} cohorte={cohorte} />
                            ))}
                        </>
                    )}

                    {datos.modulos_sueltos.length > 0 && (
                        <>
                            <h5 className="mt-4 mb-3">Mis módulos sueltos</h5>
                            <div className="card">
                                <ul className="list-group list-group-flush">
                                    {datos.modulos_sueltos.map((matricula) => (
                                        <li key={matricula.id} className="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
                                            <div className="d-flex align-items-center gap-3">
                                                <CursoImagen semilla={matricula.modulo_id} alto={42} ancho={42} className="rounded-2 flex-shrink-0" />
                                                <div>
                                                    <div className="fw-semibold">{matricula.nombre}</div>
                                                    <div className="small text-secondary">
                                                        {matricula.codigo} &middot; Versión {matricula.version} &middot; {matricula.fechas}
                                                    </div>
                                                </div>
                                            </div>
                                            <div>
                                                {matricula.resultado ? (
                                                    <>
                                                        <span className="fw-semibold me-1">{matricula.nota_final}</span>
                                                        <span className={`badge text-bg-${matricula.resultado.color}`}>{matricula.resultado.etiqueta}</span>
                                                    </>
                                                ) : (
                                                    <span className={`badge text-bg-${matricula.estado.color}`}>{matricula.estado.etiqueta}</span>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </>
                    )}

                    {datos.cohortes_anteriores.length > 0 && (
                        <>
                            <h5 className="mt-4 mb-3">Programas anteriores</h5>
                            {datos.cohortes_anteriores.map((cohorte) => (
                                <CohorteDelEstudiante key={cohorte.id} cohorte={cohorte} />
                            ))}
                        </>
                    )}

                    <h5 className="mt-4 mb-3">Calificaciones</h5>
                    <div className="table-responsive">
                        <table className="table tabla-compacta align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>Módulo</th>
                                    <th className="text-end">Nota</th>
                                    <th>Resultado</th>
                                    <th>Finalizado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {datos.calificaciones.map((matricula) => (
                                    <tr key={matricula.id}>
                                        <td>{matricula.grupo}</td>
                                        <td className="text-end fw-semibold">{matricula.nota_final ?? '--'}</td>
                                        <td>
                                            {matricula.resultado ? (
                                                <span className={`badge text-bg-${matricula.resultado.color}`}>{matricula.resultado.etiqueta}</span>
                                            ) : (
                                                '--'
                                            )}
                                        </td>
                                        <td className="small">{matricula.finalizado}</td>
                                    </tr>
                                ))}
                                {datos.calificaciones.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="text-center text-secondary py-4">
                                            Todavía no hay módulos finalizados.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Columna de bloques, como el cajon derecho de Moodle. */}
                <aside className="col-xl-4">
                    <section className="card mb-4">
                        <div className="card-body">
                            <h5 className="mb-3">Calendario</h5>
                            <div className="text-center fw-semibold mb-2 text-capitalize">{calendario.mes}</div>
                            <table className="table table-borderless text-center small mb-2 calendario">
                                <thead>
                                    <tr>
                                        {DIAS.map((dia) => (
                                            <th key={dia} className="text-secondary fw-semibold p-1">
                                                {dia}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {semanas.map((semana, fila) => (
                                        <tr key={fila}>
                                            {semana.map((numero, columna) => {
                                                const conClase = numero !== null && calendario.dias_con_clase.includes(numero);

                                                return (
                                                    <td key={columna} className="p-1">
                                                        {numero !== null && (
                                                            <span
                                                                className={`dia ${conClase ? 'con-clase' : ''} ${numero === calendario.hoy ? 'hoy' : ''}`}
                                                                title={conClase ? 'Clase en vivo' : undefined}
                                                            >
                                                                {numero}
                                                            </span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <div className="small text-secondary">
                                <span className="dia con-clase d-inline-flex me-1" style={{ width: 18, height: 18 }} />
                                Día con clase en vivo
                            </div>
                        </div>
                    </section>

                    <section className="card">
                        <div className="card-body">
                            <h5 className="mb-3">Mi resumen</h5>
                            <div className="d-flex justify-content-between py-2 border-bottom">
                                <span>Cursos actuales</span>
                                <strong>{datos.en_curso_total}</strong>
                            </div>
                            <div className="d-flex justify-content-between py-2 border-bottom">
                                <span>Módulos aprobados</span>
                                <strong>{datos.aprobadas}</strong>
                            </div>
                            <div className="d-flex justify-content-between py-2">
                                <span>Clases en los próximos 14 días</span>
                                <strong>{datos.proximas_clases_total}</strong>
                            </div>
                        </div>
                    </section>
                </aside>
            </div>
        </>
    );
}
