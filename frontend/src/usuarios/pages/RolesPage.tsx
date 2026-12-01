import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { mensajeDeError } from '@/lib/errores';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { rolesApi } from '@/usuarios/api';
import { MatrizAcceso } from '@/usuarios/components/MatrizAcceso';
import { mayusculaInicial } from '@/usuarios/formato';
import type { Rol } from '@/usuarios/tipos';

/** Replica resources/views/roles/index.blade.php y agrega debajo la matriz de acceso. */
export function RolesPage() {
    const { datos: matriz, cargando, error, recargar } = useConsulta('roles.matriz', () => rolesApi.matriz(), []);
    const navegar = useNavigate();
    const ubicacion = useLocation();

    const eliminar = async (rol: Rol) => {
        if (!window.confirm(`Eliminar el rol ${rol.nombre}?`)) {
            return;
        }
        let estado: { exito?: string; error?: string };
        try {
            estado = { exito: (await rolesApi.eliminar(rol.id)).message };
        } catch (e) {
            estado = { error: mensajeDeError(e) };
        }
        navegar(ubicacion.pathname, { replace: true, state: estado });
        recargar();
    };

    const roles = matriz?.roles ?? [];

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                    <h2 className="mb-0">Roles</h2>
                    <small className="text-secondary">{matriz ? roles.length : '…'} rol(es) en el sistema</small>
                </div>
                <Link to="/roles/nuevo" className="btn btn-primary">
                    <i className="bi bi-plus-lg me-1"></i>Nuevo rol
                </Link>
            </div>

            {error && <Alerta tipo="peligro">{error}</Alerta>}

            {cargando && !matriz ? (
                <Cargando />
            ) : (
                <>
                    <div className="card shadow-sm">
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="table-light">
                                    <tr>
                                        <th style={{ width: '60px' }}>#</th>
                                        <th>Nombre</th>
                                        <th>Descripción</th>
                                        <th className="text-center">Usuarios</th>
                                        <th className="text-end" style={{ width: '180px' }}>
                                            Acciones
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {roles.map((rol) => {
                                        const usuarios = rol.usuarios_count ?? 0;

                                        return (
                                            <tr key={rol.id}>
                                                <td className="text-secondary">{rol.id}</td>
                                                <td className="fw-semibold">{mayusculaInicial(rol.nombre)}</td>
                                                <td className="text-secondary">{rol.descripcion ?? '--'}</td>
                                                <td className="text-center">
                                                    <span className="badge text-bg-light border">{usuarios}</span>
                                                </td>
                                                <td className="text-end">
                                                    <div className="acciones">
                                                        <Link to={`/roles/${rol.id}/editar`} className="btn-accion" title="Editar">
                                                            <i className="bi bi-gear"></i>
                                                            <span className="visually-hidden">Editar</span>
                                                        </Link>

                                                        {usuarios > 0 ? (
                                                            <span className="btn-accion opacity-25" title={`Tiene ${usuarios} usuario(s) asignados`}>
                                                                <i className="bi bi-trash"></i>
                                                            </span>
                                                        ) : rol.es_sistema ? (
                                                            <span className="btn-accion opacity-25" title="Rol del sistema: no se puede eliminar">
                                                                <i className="bi bi-trash"></i>
                                                            </span>
                                                        ) : (
                                                            <button type="button" className="btn-accion peligro" title="Eliminar" onClick={() => eliminar(rol)}>
                                                                <i className="bi bi-trash"></i>
                                                                <span className="visually-hidden">Eliminar</span>
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {matriz && roles.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="text-center text-secondary py-4">
                                                No hay roles. Crea el primero.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {matriz && <MatrizAcceso matriz={matriz} />}
                </>
            )}
        </>
    );
}
