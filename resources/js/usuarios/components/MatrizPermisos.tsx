import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/auth/hooks/useAuth';
import { Alerta, Boton, Tarjeta } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { rolesApi } from '@/usuarios/api';
import type { Matriz } from '@/usuarios/tipos';

type Seleccion = Record<number, number[]>;

function seleccionInicial(matriz: Matriz): Seleccion {
    return Object.fromEntries(matriz.roles.map((rol) => [rol.id, [...rol.permisos].sort((a, b) => a - b)]));
}

function iguales(a: number[], b: number[]): boolean {
    return a.length === b.length && a.every((valor, i) => valor === b[i]);
}

/**
 * Matriz de control de acceso: filas = permisos (agrupados por recurso),
 * columnas = roles. Guarda solo los roles que cambiaron.
 */
export function MatrizPermisos({ matriz, alGuardar }: { matriz: Matriz; alGuardar: () => void }) {
    const { usuario, refrescar } = useAuth();
    const original = useMemo(() => seleccionInicial(matriz), [matriz]);
    const [seleccion, setSeleccion] = useState<Seleccion>(original);
    const [guardando, setGuardando] = useState(false);
    const [resultado, setResultado] = useState<{ tipo: 'exito' | 'peligro'; textos: string[] } | null>(null);

    useEffect(() => setSeleccion(original), [original]);

    const rolesModificados = matriz.roles.filter((rol) => !iguales(seleccion[rol.id] ?? [], original[rol.id] ?? []));

    const alternar = (rolId: number, permisoId: number) => {
        setResultado(null);
        setSeleccion((previa) => {
            const actuales = previa[rolId] ?? [];
            const nuevos = actuales.includes(permisoId) ? actuales.filter((id) => id !== permisoId) : [...actuales, permisoId];
            return { ...previa, [rolId]: nuevos.sort((a, b) => a - b) };
        });
    };

    const guardar = async () => {
        setGuardando(true);
        const exitos: string[] = [];
        const fallos: string[] = [];

        for (const rol of rolesModificados) {
            try {
                const respuesta = await rolesApi.sincronizarPermisos(rol.id, seleccion[rol.id] ?? []);
                exitos.push(respuesta.message);
            } catch (error) {
                const campos = Object.values(erroresDeCampo(error));
                fallos.push(`${rol.etiqueta}: ${campos[0] ?? mensajeDeError(error)}`);
            }
        }

        setGuardando(false);
        setResultado(fallos.length > 0 ? { tipo: 'peligro', textos: [...fallos, ...exitos] } : { tipo: 'exito', textos: exitos });

        // Si cambiaron los permisos del rol propio, se recargan sesion y menu.
        if (exitos.length > 0 && rolesModificados.some((rol) => (usuario?.roles as string[] | undefined)?.includes(rol.nombre))) {
            await refrescar().catch(() => undefined);
        }

        if (exitos.length > 0) {
            alGuardar();
        }
    };

    return (
        <Tarjeta
            titulo="Matriz de acceso"
            acciones={
                <div className="flex flex-wrap gap-2">
                    <Boton variante="secundario" disabled={rolesModificados.length === 0 || guardando} onClick={() => setSeleccion(original)}>
                        Descartar
                    </Boton>
                    <Boton cargando={guardando} disabled={rolesModificados.length === 0} onClick={guardar}>
                        Guardar permisos{rolesModificados.length > 0 ? ` (${rolesModificados.length})` : ''}
                    </Boton>
                </div>
            }
        >
            <p className="mb-4 text-sm text-texto-suave">
                Marca qué puede hacer cada rol. Los cambios aplican de inmediato a todos los usuarios con ese rol.
            </p>

            {resultado && (
                <div className="mb-4" aria-live="polite">
                    <Alerta tipo={resultado.tipo}>
                        <ul className="space-y-1">
                            {resultado.textos.map((texto) => (
                                <li key={texto}>{texto}</li>
                            ))}
                        </ul>
                    </Alerta>
                </div>
            )}

            <div className="overflow-x-auto rounded-tema border border-borde">
                <table className="w-full min-w-[560px] text-left text-sm">
                    <caption className="sr-only">Permisos por rol</caption>
                    <thead className="bg-superficie-2 text-texto-suave">
                        <tr>
                            <th scope="col" className="px-4 py-3 font-semibold">
                                Permiso
                            </th>
                            {matriz.roles.map((rol) => (
                                <th key={rol.id} scope="col" className="px-3 py-3 text-center font-semibold">
                                    {rol.etiqueta}
                                    {rolesModificados.some((r) => r.id === rol.id) && (
                                        <span className="ml-1 text-aviso" title="Con cambios sin guardar" aria-label="con cambios sin guardar">
                                            •
                                        </span>
                                    )}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    {matriz.recursos.map((grupo) => (
                        <tbody key={grupo.recurso} className="divide-y divide-borde border-t border-borde bg-superficie">
                            <tr className="bg-superficie-2/60">
                                <th colSpan={matriz.roles.length + 1} scope="colgroup" className="px-4 py-2 text-xs font-bold uppercase tracking-wide text-texto-suave">
                                    {grupo.recurso}
                                </th>
                            </tr>
                            {grupo.permisos.map((permiso) => (
                                <tr key={permiso.id} className="hover:bg-superficie-2/60">
                                    <th scope="row" className="px-4 py-2 font-normal">
                                        <span className="block text-texto">{permiso.nombre}</span>
                                        <code className="text-xs text-texto-suave">{permiso.clave}</code>
                                    </th>
                                    {matriz.roles.map((rol) => (
                                        <td key={rol.id} className="px-3 py-2 text-center">
                                            <input
                                                type="checkbox"
                                                className="size-5 cursor-pointer accent-primario"
                                                checked={(seleccion[rol.id] ?? []).includes(permiso.id)}
                                                onChange={() => alternar(rol.id, permiso.id)}
                                                aria-label={`${rol.etiqueta}: ${permiso.nombre}`}
                                            />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    ))}
                </table>
            </div>
        </Tarjeta>
    );
}
