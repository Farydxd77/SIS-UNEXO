import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Alerta, Cargando, Paginacion } from '@/components';
import { matriculasApi } from '@/matriculas/api';
import { AccionesMatricula } from '@/matriculas/components/AccionesMatricula';
import type { EstadoFlash } from '@/shared/components/MensajesFlash';
import { useConsulta } from '@/shared/hooks/useConsulta';

/** Matriculas (matriculas/index): nunca se borran, se retiran o se anulan. */
export function MatriculasPage() {
    const [parametros, setParametros] = useSearchParams();
    const navegar = useNavigate();
    const ubicacion = useLocation();

    const buscar = parametros.get('buscar') ?? '';
    const grupoId = parametros.get('grupo') ?? '';
    const estado = parametros.get('estado') ?? '';
    const pagina = Number(parametros.get('page')) || 1;

    const [filtros, setFiltros] = useState({ buscar, grupo: grupoId, estado });
    useEffect(() => setFiltros({ buscar, grupo: grupoId, estado }), [buscar, grupoId, estado]);

    const { datos, cargando, error, recargar } = useConsulta('matriculas.lista', 
        () => matriculasApi.listar({ buscar, estado, grupo_id: grupoId, page: pagina }),
        [buscar, estado, grupoId, pagina],
    );
    const { datos: opciones } = useConsulta('matriculas.opciones', () => matriculasApi.opciones(), []);

    const alFiltrar = (evento: FormEvent) => {
        evento.preventDefault();
        setParametros(Object.fromEntries(Object.entries({ buscar: filtros.buscar.trim(), grupo: filtros.grupo, estado: filtros.estado }).filter(([, valor]) => valor !== '')));
    };

    const irAPagina = (page: number) => {
        const consulta = new URLSearchParams(parametros);
        consulta.set('page', String(page));
        setParametros(consulta);
    };

    /** Como el redirect()->back()->with('exito', ...) de la vista original. */
    const alTerminarAccion = (flash: EstadoFlash) => {
        navegar(`${ubicacion.pathname}${ubicacion.search}`, { replace: true, state: flash });
        recargar();
    };

    return (
        <>
            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
                <div>
                    <h2 className="text-unexo mb-0">Matrículas</h2>
                    <small className="text-secondary">{datos ? datos.meta.total : '…'} matrícula(s). Nunca se borran: se retiran o se anulan.</small>
                </div>
                <Link to="/matriculas/nueva" className="btn btn-unexo">
                    + Inscribir
                </Link>
            </div>

            <form onSubmit={alFiltrar} className="card card-body mb-3">
                <div className="row g-2">
                    <div className="col-md-4">
                        <input
                            type="text"
                            name="buscar"
                            className="form-control"
                            placeholder="Alumno: nombre o documento..."
                            maxLength={100}
                            value={filtros.buscar}
                            onChange={(e) => setFiltros((f) => ({ ...f, buscar: e.target.value }))}
                        />
                    </div>
                    <div className="col-md-3">
                        <select name="grupo" className="form-select" value={filtros.grupo} onChange={(e) => setFiltros((f) => ({ ...f, grupo: e.target.value }))}>
                            <option value="">-- Todos los grupos --</option>
                            {(opciones?.grupos ?? []).map((g) => (
                                <option key={g.id} value={g.id}>
                                    {g.nombre}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-3">
                        <select name="estado" className="form-select" value={filtros.estado} onChange={(e) => setFiltros((f) => ({ ...f, estado: e.target.value }))}>
                            <option value="">-- Todos los estados --</option>
                            {(opciones?.estados ?? []).map((e) => (
                                <option key={e.valor} value={e.valor}>
                                    {e.texto}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-2 d-flex gap-2">
                        <button className="btn btn-secondary flex-grow-1" type="submit">
                            Filtrar
                        </button>
                        {(buscar || estado || grupoId) && (
                            <Link to="/matriculas" className="btn btn-outline-danger">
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
                <div className="card shadow-sm" aria-busy={cargando}>
                    <div className="table-responsive">
                        <table className="table table-hover tabla-compacta align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th>Alumno</th>
                                    <th>Grupo</th>
                                    <th>Origen</th>
                                    <th>Estado</th>
                                    <th className="text-end">Nota</th>
                                    <th className="text-end">Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(datos?.data ?? []).map((matricula) => (
                                    <tr key={matricula.id}>
                                        <td>
                                            <div className="fw-semibold">{matricula.estudiante.nombre_completo}</div>
                                            <div className="small text-secondary">{matricula.estudiante.documento}</div>
                                        </td>
                                        <td>
                                            <Link to={`/grupos/${matricula.grupo.id}`}>{matricula.grupo.nombre}</Link>
                                            <div>
                                                {matricula.programa_completo ? (
                                                    <span className="badge rounded-pill text-bg-primary">Programa completo</span>
                                                ) : (
                                                    <span className="badge rounded-pill text-bg-secondary">Módulo suelto</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="small">
                                            {matricula.origen_etiqueta}
                                            {matricula.crm_lead_id && <div className="text-secondary">{matricula.crm_lead_id}</div>}
                                        </td>
                                        <td>
                                            <span className={`badge text-bg-${matricula.estado_color}`} title={matricula.estado_descripcion}>
                                                {matricula.estado_etiqueta}
                                            </span>
                                        </td>
                                        <td className="text-end">{matricula.nota_final ?? '--'}</td>
                                        <td className="text-end">
                                            {/* La reubicacion se hace desde el detalle del grupo cancelado. */}
                                            <AccionesMatricula matriculaId={matricula.id} acciones={matricula.acciones} alTerminar={alTerminarAccion} />
                                        </td>
                                    </tr>
                                ))}
                                {datos && datos.data.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="text-center text-secondary py-4">
                                            No hay matrículas que coincidan con el filtro.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {datos && <Paginacion meta={datos.meta} alCambiar={irAPagina} />}
        </>
    );
}
