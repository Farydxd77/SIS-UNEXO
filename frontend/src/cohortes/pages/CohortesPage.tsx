import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alerta, Cargando, Paginacion } from '@/components';
import { cohortesApi } from '@/cohortes/api';
import { InsigniaEstado } from '@/cohortes/components/InsigniaEstado';
import { fechaCorta } from '@/cohortes/horarios';
import { useOpcionesPlanificacion } from '@/cohortes/hooks/useOpcionesPlanificacion';
import { useConsulta } from '@/shared/hooks/useConsulta';

/**
 * Cohortes vigentes o historial (?vista=historial), como cohortes/index.blade.php.
 * Vigentes / historial se eligen en las pestanas del area (layout).
 */
export function CohortesPage() {
    const [consulta, setConsulta] = useSearchParams();
    const historial = consulta.get('vista') === 'historial';
    const programaId = consulta.get('programa') ?? '';
    const estado = consulta.get('estado') ?? '';
    const pagina = consulta.get('page') ?? '';

    const [programa, setPrograma] = useState(programaId);
    const [estadoElegido, setEstadoElegido] = useState(estado);
    const { opciones } = useOpcionesPlanificacion();
    const { datos, cargando, error } = useConsulta('cohortes.lista', 
        () => cohortesApi.listar({ vista: historial ? 'historial' : '', programa: programaId, estado, page: pagina }),
        [historial, programaId, estado, pagina],
    );

    useEffect(() => {
        setPrograma(programaId);
        setEstadoElegido(estado);
    }, [programaId, estado]);

    const irA = (valores: Record<string, string>) => {
        const nueva = new URLSearchParams();
        if (historial) {
            nueva.set('vista', 'historial');
        }
        Object.entries(valores).forEach(([clave, valor]) => valor !== '' && nueva.set(clave, valor));
        setConsulta(nueva);
    };

    const filtrar = (evento: FormEvent) => {
        evento.preventDefault();
        irA({ programa, estado: estadoElegido });
    };

    const estados = (opciones?.estados_cohorte ?? []).filter((e) => e.historico === historial);

    return (
        <>
            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
                <div>
                    <h2 className="text-unexo mb-0">{historial ? 'Historial de cohortes' : 'Cohortes vigentes'}</h2>
                    <small className="text-secondary">
                        {historial
                            ? `${datos ? datos.totales.historial : '…'} cohorte(s) finalizadas o canceladas, con sus resultados`
                            : `${datos ? datos.totales.vigentes : '…'} cohorte(s) · cada cohorte es una edición de un programa`}
                    </small>
                </div>
                <Link to="/cohortes/nueva" className="btn btn-primary">
                    <i className="bi bi-plus-lg me-1"></i>Nueva cohorte
                </Link>
            </div>

            <form onSubmit={filtrar} className="card card-body mb-3">
                <div className="row g-2">
                    <div className="col-md-6">
                        <select name="programa" className="form-select" aria-label="Programa" value={programa} onChange={(e) => setPrograma(e.target.value)}>
                            <option value="">-- Todos los programas --</option>
                            {(opciones?.todos_los_programas ?? []).map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.codigo} · {p.nombre}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-4">
                        <select name="estado" className="form-select" aria-label="Estado" value={estadoElegido} onChange={(e) => setEstadoElegido(e.target.value)}>
                            <option value="">-- Todos los estados --</option>
                            {estados.map((e) => (
                                <option key={e.valor} value={e.valor}>
                                    {e.etiqueta}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-2 d-flex gap-2">
                        <button className="btn btn-secondary flex-grow-1" type="submit">
                            Filtrar
                        </button>
                        {(programaId || estado) && (
                            <Link to={historial ? '/cohortes?vista=historial' : '/cohortes'} className="btn btn-outline-danger">
                                X
                            </Link>
                        )}
                    </div>
                </div>
            </form>

            {error && <Alerta tipo="peligro">{error}</Alerta>}

            {cargando && !datos ? (
                <Cargando />
            ) : (
                datos && (
                    <>
                        <div className="card shadow-sm">
                            <div className="table-responsive">
                                <table className="table table-hover tabla-compacta align-middle mb-0">
                                    <thead className="table-light">
                                        <tr>
                                            <th>Cohorte</th>
                                            <th>Programa</th>
                                            <th>Fechas</th>
                                            <th className="text-center">Grupos</th>
                                            {historial && (
                                                <>
                                                    <th className="text-center">Matrículas</th>
                                                    <th className="text-center">Aprobadas</th>
                                                </>
                                            )}
                                            <th>Estado</th>
                                            <th className="text-end">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {datos.data.map((cohorte) => {
                                            const matriculas = cohorte.matriculas_count ?? 0;
                                            const aprobadas = cohorte.aprobadas_count ?? 0;

                                            return (
                                                <tr key={cohorte.id}>
                                                    <td className="fw-semibold">{cohorte.nombre}</td>
                                                    <td>{cohorte.programa?.codigo}</td>
                                                    <td className="small text-nowrap">
                                                        {fechaCorta(cohorte.fecha_inicio)}
                                                        {cohorte.fecha_fin && ` - ${fechaCorta(cohorte.fecha_fin)}`}
                                                    </td>
                                                    <td className="text-center">
                                                        <span className="badge text-bg-light border">{cohorte.grupos_count ?? 0}</span>
                                                    </td>
                                                    {historial && (
                                                        <>
                                                            <td className="text-center">{matriculas}</td>
                                                            <td className="text-center">
                                                                {aprobadas}{' '}
                                                                {matriculas > 0 && <span className="small text-secondary">({Math.round((aprobadas * 100) / matriculas)}%)</span>}
                                                            </td>
                                                        </>
                                                    )}
                                                    <td>
                                                        <InsigniaEstado color={cohorte.estado_color} etiqueta={cohorte.estado_etiqueta} />
                                                    </td>
                                                    <td className="text-end text-nowrap">
                                                        <div className="acciones">
                                                            <Link to={`/cohortes/${cohorte.id}`} className="btn-accion" title="Ver">
                                                                <i className="bi bi-eye"></i>
                                                                <span className="visually-hidden">Ver</span>
                                                            </Link>
                                                            {!historial && (
                                                                <Link to={`/cohortes/${cohorte.id}/editar`} className="btn-accion" title="Editar">
                                                                    <i className="bi bi-gear"></i>
                                                                    <span className="visually-hidden">Editar</span>
                                                                </Link>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {datos.data.length === 0 && (
                                            <tr>
                                                <td colSpan={historial ? 8 : 6} className="text-center text-secondary py-4">
                                                    {historial ? 'Todavía no hay cohortes finalizadas o canceladas.' : 'No hay cohortes que coincidan con el filtro.'}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <Paginacion meta={datos.meta} alCambiar={(page) => irA({ programa: programaId, estado, page: String(page) })} />
                    </>
                )
            )}
        </>
    );
}
