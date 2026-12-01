import { Link, useParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { usuariosApi } from '@/usuarios/api';
import { fechaHora, mayusculaInicial } from '@/usuarios/formato';

/** Replica resources/views/usuarios/show.blade.php. */
export function UsuarioDetallePage() {
    const { id } = useParams();
    const { datos: usuario, error } = useConsulta('usuarios.detalle', () => usuariosApi.obtener(Number(id)), [id]);

    if (error) {
        return <Alerta tipo="peligro">{error}</Alerta>;
    }
    if (!usuario) {
        return <Cargando />;
    }

    return (
        <div className="row justify-content-center">
            <div className="col-lg-8">
                <div className="card shadow-sm">
                    <div className="card-header bg-white d-flex justify-content-between align-items-center">
                        <h4 className="mb-0">{usuario.nombre_completo}</h4>
                        {usuario.activo ? <span className="badge text-bg-success">Activo</span> : <span className="badge text-bg-secondary">Inactivo</span>}
                    </div>
                    <div className="card-body">
                        <dl className="row mb-0">
                            <dt className="col-sm-4 text-secondary">ID</dt>
                            <dd className="col-sm-8">{usuario.id}</dd>

                            <dt className="col-sm-4 text-secondary">Documento</dt>
                            <dd className="col-sm-8">{usuario.documento}</dd>

                            <dt className="col-sm-4 text-secondary">Correo personal</dt>
                            <dd className="col-sm-8">{usuario.email}</dd>

                            <dt className="col-sm-4 text-secondary">Correo institucional</dt>
                            <dd className="col-sm-8">{usuario.correo_institucional ?? '--'}</dd>

                            <dt className="col-sm-4 text-secondary">Teléfono</dt>
                            <dd className="col-sm-8">{usuario.telefono}</dd>

                            <dt className="col-sm-4 text-secondary">Roles</dt>
                            <dd className="col-sm-8">
                                {usuario.rol ? (
                                    <span className="badge text-bg-primary">{mayusculaInicial(usuario.rol.nombre)}</span>
                                ) : (
                                    <span className="text-secondary">sin roles asignados</span>
                                )}
                            </dd>

                            <dt className="col-sm-4 text-secondary">Registrado</dt>
                            <dd className="col-sm-8">{fechaHora(usuario.creado)}</dd>
                        </dl>
                    </div>
                    <div className="card-footer bg-white d-flex gap-2">
                        <Link to={`/usuarios/${usuario.id}/editar`} className="btn btn-primary">
                            Editar
                        </Link>
                        <Link to="/usuarios" className="btn btn-outline-secondary">
                            Volver al listado
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
