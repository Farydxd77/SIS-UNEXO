import { Link } from 'react-router-dom';
import { Alerta, Cargando, Paginacion } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { modulosApi } from '../api';
import { FiltrosCatalogo, useFiltrosCatalogo } from '../components/FiltrosCatalogo';
import { formatoMonto } from '../utilidades';

/** Lista de modulos (modulos/index). */
export function ModulosPage() {
    const [filtros, cambiarFiltros] = useFiltrosCatalogo();
    const { datos, cargando, error } = useConsulta('modulos.lista', () => modulosApi.listar(filtros), [filtros.buscar, filtros.estado, filtros.page]);

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                    <h2 className="text-unexo mb-0">Módulos</h2>
                    <small className="text-secondary">{datos ? datos.meta.total : '…'} módulo(s) en el catálogo</small>
                </div>
                <Link to="/modulos/nuevo" className="btn btn-primary">
                    <i className="bi bi-plus-lg me-1" />
                    Nuevo módulo
                </Link>
            </div>

            <FiltrosCatalogo filtros={filtros} alFiltrar={cambiarFiltros} rutaLista="/modulos" />

            {error && <Alerta tipo="peligro">{error}</Alerta>}

            <div className="card shadow-sm">
                <div className="table-responsive">
                    <table className="table table-hover tabla-compacta align-middle mb-0">
                        <thead className="table-light">
                            <tr>
                                <th>Código</th>
                                <th>Nombre</th>
                                <th className="text-end">Horas</th>
                                <th className="text-end">Precio</th>
                                <th className="text-center">Programas</th>
                                <th className="text-center">Grupos</th>
                                <th>Suelto</th>
                                <th>Estado</th>
                                <th className="text-end">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {cargando && !datos ? (
                                <tr>
                                    <td colSpan={9}>
                                        <Cargando />
                                    </td>
                                </tr>
                            ) : datos && datos.data.length > 0 ? (
                                datos.data.map((modulo) => (
                                    <tr key={modulo.id}>
                                        <td className="fw-semibold">{modulo.codigo}</td>
                                        <td>{modulo.nombre}</td>
                                        <td className="text-end">{modulo.horas}h</td>
                                        <td className="text-end">Bs {formatoMonto(modulo.precio)}</td>
                                        <td className="text-center">
                                            <span className="badge text-bg-light border">{modulo.programas_count ?? 0}</span>
                                        </td>
                                        <td className="text-center">
                                            <span className="badge text-bg-light border">{modulo.grupos_count ?? 0}</span>
                                        </td>
                                        <td>{modulo.se_oferta_por_separado ? <span className="text-success">Si</span> : <span className="text-secondary">No</span>}</td>
                                        <td>
                                            <span className={`badge text-bg-${modulo.estado_color}`}>{modulo.estado_etiqueta}</span>
                                        </td>
                                        <td className="text-end text-nowrap">
                                            <div className="acciones">
                                                <Link to={`/modulos/${modulo.id}`} className="btn-accion" title="Ver">
                                                    <i className="bi bi-eye" />
                                                    <span className="visually-hidden">Ver</span>
                                                </Link>
                                                <Link to={`/modulos/${modulo.id}/editar`} className="btn-accion" title="Editar">
                                                    <i className="bi bi-gear" />
                                                    <span className="visually-hidden">Editar</span>
                                                </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={9} className="text-center text-secondary py-4">
                                        No hay módulos que coincidan con el filtro.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {datos && <Paginacion meta={datos.meta} alCambiar={(page) => cambiarFiltros({ page })} />}
        </>
    );
}
