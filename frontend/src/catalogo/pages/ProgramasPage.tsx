import { Link } from 'react-router-dom';
import { Alerta, Cargando, Paginacion } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { programasApi } from '../api';
import { FiltrosCatalogo, useFiltrosCatalogo } from '../components/FiltrosCatalogo';
import { formatoMonto } from '../utilidades';

/** Lista de programas (programas/index). */
export function ProgramasPage() {
    const [filtros, cambiarFiltros] = useFiltrosCatalogo();
    const { datos, cargando, error } = useConsulta('programas.lista', () => programasApi.listar(filtros), [filtros.buscar, filtros.estado, filtros.page]);

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                    <h2 className="text-unexo mb-0">Programas</h2>
                    <small className="text-secondary">{datos ? datos.meta.total : '…'} programa(s) en el catálogo</small>
                </div>
                <Link to="/programas/nuevo" className="btn btn-primary">
                    <i className="bi bi-plus-lg me-1" />
                    Nuevo programa
                </Link>
            </div>

            <FiltrosCatalogo filtros={filtros} alFiltrar={cambiarFiltros} rutaLista="/programas" />

            {error && <Alerta tipo="peligro">{error}</Alerta>}

            <div className="card shadow-sm">
                <div className="table-responsive">
                    <table className="table table-hover tabla-compacta align-middle mb-0">
                        <thead className="table-light">
                            <tr>
                                <th>Código</th>
                                <th>Nombre</th>
                                <th>Módulos</th>
                                <th className="text-end">Precio contado</th>
                                <th className="text-center">Cohortes</th>
                                <th>Estado</th>
                                <th className="text-end">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {cargando && !datos ? (
                                <tr>
                                    <td colSpan={7}>
                                        <Cargando />
                                    </td>
                                </tr>
                            ) : datos && datos.data.length > 0 ? (
                                datos.data.map((programa) => {
                                    const asignados = programa.modulos_count ?? 0;
                                    const completa = asignados >= programa.cantidad_modulos;

                                    return (
                                        <tr key={programa.id}>
                                            <td className="fw-semibold">{programa.codigo}</td>
                                            <td>{programa.nombre}</td>
                                            <td>
                                                <span className={`badge text-bg-${completa ? 'success' : 'warning'}`}>
                                                    {completa ? `${asignados} módulos` : `${asignados} de ${programa.cantidad_modulos} módulos`}
                                                </span>
                                            </td>
                                            <td className="text-end">Bs {formatoMonto(programa.precio_contado)}</td>
                                            <td className="text-center">
                                                <span className="badge text-bg-light border">{programa.cohortes_count ?? 0}</span>
                                            </td>
                                            <td>
                                                <span className={`badge text-bg-${programa.estado_color}`}>{programa.estado_etiqueta}</span>
                                            </td>
                                            <td className="text-end text-nowrap">
                                                <div className="acciones">
                                                    <Link to={`/programas/${programa.id}/editar`} className="btn-accion" title="Editar sus datos y sus módulos">
                                                        <i className="bi bi-pencil" />
                                                        <span className="visually-hidden">Editar</span>
                                                    </Link>
                                                    <Link to={`/programas/${programa.id}`} className="btn-accion" title="Ver ficha y cohortes">
                                                        <i className="bi bi-eye" />
                                                        <span className="visually-hidden">Ver</span>
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={7} className="text-center text-secondary py-4">
                                        No hay programas que coincidan con el filtro.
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
