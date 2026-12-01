import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Alerta, Cargando, Paginacion } from '@/components';
import { mensajeDeError } from '@/lib/errores';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { rolesApi, usuariosApi } from '@/usuarios/api';
import { iniciales, mayusculaInicial } from '@/usuarios/formato';
import type { FiltrosUsuarios, UsuarioAdmin } from '@/usuarios/tipos';

/** Replica resources/views/usuarios/index.blade.php: filtros en la URL (?buscar=&rol=&estado=&page=). */
export function UsuariosPage() {
    const [parametros, setParametros] = useSearchParams();
    const navegar = useNavigate();
    const ubicacion = useLocation();

    const filtros: FiltrosUsuarios = {
        buscar: parametros.get('buscar') ?? '',
        rol: parametros.get('rol') ?? '',
        estado: parametros.get('estado') ?? '',
        page: parametros.get('page') ?? '',
    };
    const hayFiltros = filtros.buscar !== '' || filtros.rol !== '' || filtros.estado !== '';

    const { datos, cargando, error, recargar } = useConsulta('usuarios.lista', () => usuariosApi.listar(filtros), [parametros.toString()]);
    const { datos: roles } = useConsulta('roles.opciones', () => rolesApi.opciones(), []);

    const alFiltrar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        const formulario = new FormData(evento.currentTarget);
        const nuevos = new URLSearchParams();
        for (const campo of ['buscar', 'rol', 'estado']) {
            const valor = String(formulario.get(campo) ?? '').trim();
            if (valor !== '') {
                nuevos.set(campo, valor);
            }
        }
        setParametros(nuevos);
    };

    const cambiarPagina = (pagina: number) => {
        const nuevos = new URLSearchParams(parametros);
        nuevos.set('page', String(pagina));
        setParametros(nuevos);
    };

    /** Como el redirect()->back()->with('exito') del original: misma URL, con mensaje. */
    const volverConMensaje = (estado: { exito?: string; error?: string }) => {
        navegar(`${ubicacion.pathname}${ubicacion.search}`, { replace: true, state: estado });
        recargar();
    };

    const desactivar = async (usuario: UsuarioAdmin) => {
        if (!window.confirm(`Desactivar a ${usuario.nombre_completo}?`)) {
            return;
        }
        try {
            const respuesta = await usuariosApi.cambiarEstado(usuario.id, false);
            volverConMensaje({ exito: respuesta.message });
        } catch (e) {
            volverConMensaje({ error: mensajeDeError(e) });
        }
    };

    const activar = async (usuario: UsuarioAdmin) => {
        try {
            const respuesta = await usuariosApi.cambiarEstado(usuario.id, true);
            volverConMensaje({ exito: respuesta.message });
        } catch (e) {
            volverConMensaje({ error: mensajeDeError(e) });
        }
    };

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                    <h2 className="mb-0">Usuarios</h2>
                    <small className="text-secondary">{datos ? datos.meta.total : '…'} usuario(s)</small>
                </div>
                <Link to="/usuarios/nuevo" className="btn btn-primary">
                    <i className="bi bi-plus-lg me-1"></i>Nuevo usuario
                </Link>
            </div>

            <form key={parametros.toString()} onSubmit={alFiltrar} className="card card-body mb-3">
                <div className="row g-2">
                    <div className="col-md-5">
                        <input
                            type="text"
                            name="buscar"
                            className="form-control"
                            placeholder="Nombre, apellidos, documento o correo..."
                            defaultValue={filtros.buscar}
                            maxLength={100}
                            aria-label="Buscar"
                        />
                    </div>
                    <div className="col-md-3">
                        <select name="rol" className="form-select" defaultValue={filtros.rol} aria-label="Rol">
                            <option value="">-- Todos los roles --</option>
                            {(roles ?? []).map((rol) => (
                                <option key={rol.id} value={rol.id}>
                                    {mayusculaInicial(rol.nombre)}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-2">
                        <select name="estado" className="form-select" defaultValue={filtros.estado} aria-label="Estado">
                            <option value="">-- Todos --</option>
                            <option value="1">Activos</option>
                            <option value="0">Inactivos</option>
                        </select>
                    </div>
                    <div className="col-md-2 d-flex gap-2">
                        <button className="btn btn-secondary flex-grow-1" type="submit">
                            Filtrar
                        </button>
                        {hayFiltros && (
                            <Link to="/usuarios" className="btn btn-outline-danger">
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
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th style={{ width: '60px' }}>#</th>
                                    <th>Nombre completo</th>
                                    <th>Documento</th>
                                    <th>Correo</th>
                                    <th>Teléfono</th>
                                    <th>Roles</th>
                                    <th>Estado</th>
                                    <th className="text-end" style={{ width: '120px' }}>
                                        Acciones
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {(datos?.data ?? []).map((usuario) => (
                                    <tr key={usuario.id} className={usuario.activo ? '' : 'table-secondary'}>
                                        <td className="text-secondary">{usuario.id}</td>
                                        <td>
                                            <Link to={`/usuarios/${usuario.id}`} className="d-inline-flex align-items-center gap-2">
                                                <span className="avatar" style={{ width: '30px', height: '30px', fontSize: '.7rem' }}>
                                                    {iniciales(usuario.nombre, usuario.apellidos)}
                                                </span>
                                                {usuario.nombre_completo}
                                            </Link>
                                        </td>
                                        <td>{usuario.documento}</td>
                                        <td className="small">
                                            {usuario.email}
                                            {usuario.correo_institucional && (
                                                <>
                                                    <br />
                                                    <span className="text-secondary">{usuario.correo_institucional}</span>
                                                </>
                                            )}
                                        </td>
                                        <td>{usuario.telefono}</td>
                                        <td>
                                            {usuario.rol ? (
                                                <span className="badge text-bg-light border">{mayusculaInicial(usuario.rol.nombre)}</span>
                                            ) : (
                                                <span className="text-secondary small">--</span>
                                            )}
                                        </td>
                                        <td>
                                            {usuario.activo ? (
                                                <span className="badge text-bg-success">Activo</span>
                                            ) : (
                                                <span className="badge text-bg-secondary">Inactivo</span>
                                            )}
                                        </td>
                                        <td className="text-end">
                                            <div className="acciones">
                                                <Link to={`/usuarios/${usuario.id}`} className="btn-accion" title="Ver perfil">
                                                    <i className="bi bi-eye"></i>
                                                    <span className="visually-hidden">Ver</span>
                                                </Link>
                                                <Link to={`/usuarios/${usuario.id}/editar`} className="btn-accion" title="Editar">
                                                    <i className="bi bi-gear"></i>
                                                    <span className="visually-hidden">Editar</span>
                                                </Link>
                                                {usuario.activo ? (
                                                    <button type="button" className="btn-accion peligro" title="Desactivar" onClick={() => desactivar(usuario)}>
                                                        <i className="bi bi-person-slash"></i>
                                                        <span className="visually-hidden">Desactivar</span>
                                                    </button>
                                                ) : (
                                                    <button type="button" className="btn-accion exito" title="Activar" onClick={() => activar(usuario)}>
                                                        <i className="bi bi-person-check"></i>
                                                        <span className="visually-hidden">Activar</span>
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {datos && datos.data.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="text-center text-secondary py-4">
                                            No hay usuarios que coincidan con el filtro.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {datos && <Paginacion meta={datos.meta} alCambiar={cambiarPagina} />}
        </>
    );
}
