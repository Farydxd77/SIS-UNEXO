import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alerta, Cargando, Paginacion } from '@/components';
import { gruposApi } from '@/cohortes/api';
import { InsigniaEstado } from '@/cohortes/components/InsigniaEstado';
import { fechaCorta } from '@/cohortes/horarios';
import { useOpcionesPlanificacion } from '@/cohortes/hooks/useOpcionesPlanificacion';
import type { FiltrosGrupos } from '@/cohortes/tipos';
import { useConsulta } from '@/shared/hooks/useConsulta';

const CAMPOS = ['estado', 'modulo', 'docente', 'desde', 'hasta'] as const;

type Filtros = Omit<FiltrosGrupos, 'page'>;

/** Todos los grupos (de cohorte o de modulo suelto) con filtros, como grupos/index.blade.php. */
export function GruposPage() {
    const [consulta, setConsulta] = useSearchParams();
    const aplicados = Object.fromEntries(CAMPOS.map((campo) => [campo, consulta.get(campo) ?? ''])) as Filtros;
    const pagina = consulta.get('page') ?? '';
    const claveConsulta = consulta.toString();

    const [filtros, setFiltros] = useState<Filtros>(aplicados);
    const { opciones } = useOpcionesPlanificacion();
    const { datos, cargando, error } = useConsulta('grupos.lista', () => gruposApi.listar({ ...aplicados, page: pagina }), [claveConsulta]);

    useEffect(() => {
        setFiltros(Object.fromEntries(CAMPOS.map((campo) => [campo, consulta.get(campo) ?? ''])) as Filtros);
    }, [claveConsulta]);

    const irA = (valores: Record<string, string>) =>
        setConsulta(Object.fromEntries(Object.entries(valores).filter(([, valor]) => valor !== '')));

    const filtrar = (evento: FormEvent) => {
        evento.preventDefault();
        irA(filtros);
    };

    const cambiar = (campo: keyof Filtros, valor: string) => setFiltros({ ...filtros, [campo]: valor });

    return (
        <>
            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
                <div>
                    <h2 className="text-unexo mb-0">Grupos</h2>
                    <small className="text-secondary">{datos ? datos.meta.total : '…'} grupo(s)</small>
                </div>
                <Link to="/grupos/nuevo" className="btn btn-primary">
                    <i className="bi bi-plus-lg me-1"></i>Nuevo grupo
                </Link>
            </div>

            <form onSubmit={filtrar} className="card card-body mb-3">
                <div className="row g-2">
                    <div className="col-md-2">
                        <select name="estado" className="form-select" aria-label="Estado" value={filtros.estado} onChange={(e) => cambiar('estado', e.target.value)}>
                            <option value="">Estado</option>
                            {(opciones?.estados_grupo ?? []).map((e) => (
                                <option key={e.valor} value={e.valor}>
                                    {e.etiqueta}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-3">
                        <select name="modulo" className="form-select" aria-label="Módulo" value={filtros.modulo} onChange={(e) => cambiar('modulo', e.target.value)}>
                            <option value="">Módulo</option>
                            {(opciones?.todos_los_modulos ?? []).map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.nombre}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-3">
                        <select name="docente" className="form-select" aria-label="Docente" value={filtros.docente} onChange={(e) => cambiar('docente', e.target.value)}>
                            <option value="">Docente</option>
                            {(opciones?.todos_los_docentes ?? []).map((d) => (
                                <option key={d.id} value={d.id}>
                                    {d.nombre_completo}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="col-6 col-md-1">
                        <input type="date" name="desde" className="form-control" title="Desde" aria-label="Desde" value={filtros.desde} onChange={(e) => cambiar('desde', e.target.value)} />
                    </div>
                    <div className="col-6 col-md-1">
                        <input type="date" name="hasta" className="form-control" title="Hasta" aria-label="Hasta" value={filtros.hasta} onChange={(e) => cambiar('hasta', e.target.value)} />
                    </div>
                    <div className="col-md-2 d-flex gap-2">
                        <button className="btn btn-secondary flex-grow-1" type="submit">
                            Filtrar
                        </button>
                        {CAMPOS.some((campo) => aplicados[campo] !== '') && (
                            <Link to="/grupos" className="btn btn-outline-danger">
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
                                            <th>Grupo</th>
                                            <th>Cohorte</th>
                                            <th>Docente</th>
                                            <th>Fechas</th>
                                            <th>Horario</th>
                                            <th className="text-center">Cupo</th>
                                            <th>Estado</th>
                                            <th className="text-end">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {datos.data.map((grupo) => (
                                            <tr key={grupo.id}>
                                                <td className="fw-semibold">{grupo.nombre}</td>
                                                <td className="small">{grupo.cohorte?.nombre ?? 'Módulo suelto'}</td>
                                                <td className="small">{grupo.docente?.nombre_completo ?? '--'}</td>
                                                <td className="small text-nowrap">
                                                    {fechaCorta(grupo.fecha_inicio, true)} - {fechaCorta(grupo.fecha_fin, true)}
                                                </td>
                                                <td className="small">{grupo.resumen_horario || '--'}</td>
                                                <td className="text-center">
                                                    {/* Avance hacia el cupo minimo: "14 / 20" */}
                                                    <span className={`badge text-bg-${(grupo.inscritos ?? 0) >= grupo.cupo_minimo ? 'success' : 'warning'}`}>
                                                        {grupo.inscritos ?? 0} / {grupo.cupo_minimo}
                                                    </span>
                                                </td>
                                                <td>
                                                    <InsigniaEstado color={grupo.estado_color} etiqueta={grupo.estado_etiqueta} />
                                                </td>
                                                <td className="text-end text-nowrap">
                                                    <div className="acciones">
                                                        <Link to={`/grupos/${grupo.id}`} className="btn-accion" title="Ver">
                                                            <i className="bi bi-eye"></i>
                                                            <span className="visually-hidden">Ver</span>
                                                        </Link>
                                                        <Link to={`/grupos/${grupo.id}/editar`} className="btn-accion" title="Editar">
                                                            <i className="bi bi-gear"></i>
                                                            <span className="visually-hidden">Editar</span>
                                                        </Link>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {datos.data.length === 0 && (
                                            <tr>
                                                <td colSpan={8} className="text-center text-secondary py-4">
                                                    No hay grupos que coincidan con el filtro.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <Paginacion meta={datos.meta} alCambiar={(page) => irA({ ...aplicados, page: String(page) })} />
                    </>
                )
            )}
        </>
    );
}
