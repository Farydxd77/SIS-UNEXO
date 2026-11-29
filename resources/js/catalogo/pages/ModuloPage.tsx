import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alerta, Boton, Cargando, Tarjeta } from '@/components';
import { formatearMoneda } from '@/lib/formato';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { modulosApi } from '../api';
import { CambioEstado } from '../components/CambioEstado';
import { FormularioModulo } from '../components/FormularioModulo';
import { InsigniaEstado } from '../components/InsigniaEstado';
import type { Modulo } from '../tipos';

/** Detalle del modulo: datos, estado comercial y programas en que esta. */
export function ModuloPage() {
    const id = Number(useParams().id);
    const consulta = useConsulta(() => modulosApi.obtener(id), [id]);
    const [local, setModulo] = useState<Modulo | null>(null);
    const modulo = local ?? consulta.datos;
    const [editando, setEditando] = useState(false);
    const [aviso, setAviso] = useState<string | null>(null);

    if (consulta.cargando && !modulo) {
        return <Cargando />;
    }

    if (consulta.error || !modulo) {
        return (
            <div className="space-y-4">
                <Alerta tipo="peligro">{consulta.error ?? 'No encontramos el módulo.'}</Alerta>
                <Link to="/catalogo?pestana=modulos" className="text-primario hover:underline">
                    ← Volver al catálogo
                </Link>
            </div>
        );
    }

    const textos: [string, string | null][] = [
        ['Descripción', modulo.descripcion],
        ['Requisitos', modulo.requisitos],
        ['Temario', modulo.temario],
    ];

    return (
        <>
            <Link to="/catalogo?pestana=modulos" className="mb-2 inline-block text-sm text-primario hover:underline">
                ← Catálogo
            </Link>
            <EncabezadoPagina
                titulo={modulo.nombre}
                descripcion={`Módulo ${modulo.codigo}`}
                acciones={
                    <Boton variante="secundario" onClick={() => setEditando(true)}>
                        Editar
                    </Boton>
                }
            />

            {aviso && (
                <div className="mb-4">
                    <Alerta tipo="exito">{aviso}</Alerta>
                </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
                <Tarjeta titulo="Datos del módulo">
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                            <dt className="text-texto-suave">Horas</dt>
                            <dd className="text-lg font-bold">{modulo.horas}</dd>
                        </div>
                        <div>
                            <dt className="text-texto-suave">Precio</dt>
                            <dd className="text-lg font-bold">{modulo.precio === null ? '—' : formatearMoneda(modulo.precio)}</dd>
                        </div>
                        <div>
                            <dt className="text-texto-suave">Por separado</dt>
                            <dd>{modulo.se_oferta_por_separado ? 'Sí' : 'No'}</dd>
                        </div>
                        <div>
                            <dt className="text-texto-suave">Grupos abiertos</dt>
                            <dd>{modulo.grupos_count ?? 0}</dd>
                        </div>
                        {textos
                            .filter(([, valor]) => valor)
                            .map(([titulo, valor]) => (
                                <div key={titulo} className="col-span-2">
                                    <dt className="text-texto-suave">{titulo}</dt>
                                    <dd className="whitespace-pre-line">{valor}</dd>
                                </div>
                            ))}
                    </dl>
                    <div className="mt-5 border-t border-borde pt-4">
                        <CambioEstado
                            estado={modulo.estado_comercial}
                            etiqueta={modulo.estado_etiqueta}
                            transiciones={modulo.transiciones}
                            alCambiar={async (destino) => {
                                const respuesta = await modulosApi.cambiarEstado(modulo.id, destino);
                                setModulo(respuesta.data);
                                setAviso(null);
                                return respuesta.message;
                            }}
                        />
                    </div>
                </Tarjeta>

                <Tarjeta titulo={`Programas que lo incluyen (${modulo.programas?.length ?? 0})`}>
                    {modulo.programas?.length ? (
                        <ul className="divide-y divide-borde">
                            {modulo.programas.map((programa) => (
                                <li key={programa.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                                    <Link to={`/catalogo/programas/${programa.id}`} className="font-semibold text-primario hover:underline">
                                        {programa.codigo} · {programa.nombre}
                                    </Link>
                                    <span className="flex items-center gap-2 text-sm text-texto-suave">
                                        Posición {programa.orden}
                                        <InsigniaEstado estado={programa.estado_comercial} etiqueta={programa.estado_etiqueta} />
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-texto-suave">Todavía no forma parte de ningún programa.</p>
                    )}
                </Tarjeta>
            </div>

            <FormularioModulo
                abierto={editando}
                modulo={modulo}
                alCerrar={() => setEditando(false)}
                alGuardar={(nuevo, mensaje) => {
                    setEditando(false);
                    setModulo(nuevo);
                    setAviso(mensaje);
                }}
            />
        </>
    );
}
