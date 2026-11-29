import { Fragment } from 'react';
import { mayusculaInicial } from '@/usuarios/formato';
import type { Matriz } from '@/usuarios/tipos';

/**
 * Matriz de acceso rol x permiso (solo lectura: se define en config/acceso.php),
 * con el mismo estilo de tablas de las vistas originales.
 */
export function MatrizAcceso({ matriz }: { matriz: Matriz }) {
    return (
        <section className="mt-4" aria-labelledby="titulo-matriz">
            <div className="mb-3">
                <h4 id="titulo-matriz" className="mb-0">
                    Matriz de acceso
                </h4>
                <small className="text-secondary">Qué puede hacer cada rol. Se define en el código del sistema y es de solo lectura.</small>
            </div>

            <div className="card shadow-sm">
                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                            <tr>
                                <th>Permiso</th>
                                {matriz.roles.map((rol) => (
                                    <th key={rol.id} className="text-center">
                                        {mayusculaInicial(rol.nombre)}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {matriz.recursos.map(({ recurso, permisos }) => (
                                <Fragment key={recurso}>
                                    <tr className="table-light">
                                        <th colSpan={matriz.roles.length + 1} className="small text-uppercase text-secondary">
                                            {recurso}
                                        </th>
                                    </tr>
                                    {permisos.map((permiso) => (
                                        <tr key={permiso.clave}>
                                            <td>
                                                {permiso.nombre}
                                                <br />
                                                <span className="text-secondary small">{permiso.clave}</span>
                                            </td>
                                            {matriz.roles.map((rol) => (
                                                <td key={rol.id} className="text-center">
                                                    {rol.permisos.includes(permiso.clave) ? (
                                                        <i className="bi bi-check-lg text-success" role="img" aria-label="Permitido"></i>
                                                    ) : (
                                                        <span className="text-secondary small" aria-label="Sin acceso">
                                                            --
                                                        </span>
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </Fragment>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    );
}
