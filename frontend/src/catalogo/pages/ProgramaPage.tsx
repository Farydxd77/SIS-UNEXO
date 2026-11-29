import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Alerta, Boton, Cargando, Tarjeta } from '@/components';
import { formatearMoneda } from '@/lib/formato';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { programasApi } from '../api';
import { CambioEstado } from '../components/CambioEstado';
import { EstructuraPrograma } from '../components/EstructuraPrograma';
import { FormularioPrograma } from '../components/FormularioPrograma';
import type { Programa } from '../tipos';

/** Detalle del programa: datos, estado comercial y su lista ordenada de modulos. */
export function ProgramaPage() {
    const id = Number(useParams().id);
    const ubicacion = useLocation();
    const consulta = useConsulta(() => programasApi.obtener(id), [id]);
    const [local, setPrograma] = useState<Programa | null>(null);
    const programa = local ?? consulta.datos;
    const [editando, setEditando] = useState(false);
    const [aviso, setAviso] = useState<string | null>((ubicacion.state as { aviso?: string } | null)?.aviso ?? null);

    if (consulta.cargando && !programa) {
        return <Cargando />;
    }

    if (consulta.error || !programa) {
        return (
            <div className="space-y-4">
                <Alerta tipo="peligro">{consulta.error ?? 'No encontramos el programa.'}</Alerta>
                <Link to="/catalogo" className="text-primario hover:underline">
                    ← Volver al catálogo
                </Link>
            </div>
        );
    }

    const actualizar = (nuevo: Programa, mensaje: string) => {
        setPrograma(nuevo);
        setAviso(mensaje);
    };

    const asignados = programa.modulos?.length ?? 0;

    return (
        <>
            <Link to="/catalogo" className="mb-2 inline-block text-sm text-primario hover:underline">
                ← Catálogo
            </Link>
            <EncabezadoPagina
                titulo={programa.nombre}
                descripcion={`Programa ${programa.codigo}`}
                acciones={
                    <Boton variante="secundario" onClick={() => setEditando(true)}>
                        Editar datos
                    </Boton>
                }
            />

            {aviso && (
                <div className="mb-4">
                    <Alerta tipo="exito">{aviso}</Alerta>
                </div>
            )}

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                <Tarjeta titulo="Datos del programa">
                    <dl className="space-y-3 text-sm">
                        <div>
                            <dt className="text-texto-suave">Precio al contado</dt>
                            <dd className="text-lg font-bold">{programa.precio_contado === null ? '—' : formatearMoneda(programa.precio_contado)}</dd>
                        </div>
                        <div>
                            <dt className="text-texto-suave">Estructura</dt>
                            <dd className={asignados >= programa.cantidad_modulos && asignados > 0 ? 'text-exito' : 'text-aviso'}>
                                {asignados} de {programa.cantidad_modulos} módulos asignados
                            </dd>
                        </div>
                        <div>
                            <dt className="text-texto-suave">Cohortes</dt>
                            <dd>{programa.cohortes_count ?? 0}</dd>
                        </div>
                        {programa.descripcion && (
                            <div>
                                <dt className="text-texto-suave">Descripción</dt>
                                <dd className="whitespace-pre-line">{programa.descripcion}</dd>
                            </div>
                        )}
                    </dl>
                    <div className="mt-5 border-t border-borde pt-4">
                        <CambioEstado
                            estado={programa.estado_comercial}
                            etiqueta={programa.estado_etiqueta}
                            transiciones={programa.transiciones}
                            alCambiar={async (destino) => {
                                const respuesta = await programasApi.cambiarEstado(programa.id, destino);
                                setPrograma(respuesta.data);
                                setAviso(null);
                                return respuesta.message;
                            }}
                        />
                        <p className="mt-2 text-xs text-texto-suave">Al abrir el programa también se abren sus módulos que estén en borrador.</p>
                    </div>
                </Tarjeta>

                <EstructuraPrograma programa={programa} alGuardar={actualizar} />
            </div>

            <FormularioPrograma
                abierto={editando}
                programa={programa}
                alCerrar={() => setEditando(false)}
                alGuardar={(nuevo, mensaje) => {
                    setEditando(false);
                    actualizar(nuevo, mensaje);
                }}
            />
        </>
    );
}
