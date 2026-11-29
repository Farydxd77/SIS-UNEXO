import { Fragment } from 'react';
import { Tarjeta } from '@/components';
import type { Matriz } from '@/usuarios/tipos';

/**
 * Matriz de control de acceso: rol x permiso, agrupada por recurso.
 * Es de solo lectura: se define en config/acceso.php del backend.
 */
export function MatrizPermisos({ matriz }: { matriz: Matriz }) {
    return (
        <Tarjeta titulo="Matriz de acceso">
            <p className="mb-4 text-sm text-texto-suave">Qué puede hacer cada rol. El servidor la aplica en cada petición (403 si no corresponde).</p>

            <div className="overflow-x-auto rounded-tema border border-borde">
                <table className="w-full min-w-[640px] text-left text-sm">
                    <caption className="sr-only">Permisos de cada rol agrupados por recurso</caption>
                    <thead className="bg-superficie-2 text-texto-suave">
                        <tr>
                            <th scope="col" className="px-4 py-3 font-semibold">
                                Permiso
                            </th>
                            {matriz.roles.map((rol) => (
                                <th key={rol.id} scope="col" className="px-4 py-3 text-center font-semibold capitalize">
                                    {rol.etiqueta}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-borde bg-superficie">
                        {matriz.recursos.map(({ recurso, permisos }) => (
                            <Fragment key={recurso}>
                                <tr className="bg-superficie-2/60">
                                    <th scope="rowgroup" colSpan={matriz.roles.length + 1} className="px-4 py-2 text-xs font-bold tracking-wider text-texto-suave uppercase">
                                        {recurso}
                                    </th>
                                </tr>
                                {permisos.map((permiso) => (
                                    <tr key={permiso.clave}>
                                        <th scope="row" className="px-4 py-2 font-normal">
                                            {permiso.nombre}
                                            <span className="block text-xs text-texto-suave">{permiso.clave}</span>
                                        </th>
                                        {matriz.roles.map((rol) => {
                                            const tiene = rol.permisos.includes(permiso.clave);

                                            return (
                                                <td key={rol.id} className="px-4 py-2 text-center">
                                                    <span aria-label={tiene ? 'Permitido' : 'Sin acceso'} className={tiene ? 'font-bold text-exito' : 'text-texto-suave'}>
                                                        {tiene ? '✓' : '—'}
                                                    </span>
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </Fragment>
                        ))}
                    </tbody>
                </table>
            </div>
        </Tarjeta>
    );
}
