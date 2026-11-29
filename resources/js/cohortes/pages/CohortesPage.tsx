import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alerta, Boton, Cargando, Paginacion, Selector, Tabla, type Columna } from '@/components';
import { cohortesApi } from '@/cohortes/api';
import { InsigniaEstado } from '@/cohortes/components/InsigniaEstado';
import { ListadoGrupos } from '@/cohortes/components/ListadoGrupos';
import { ModalNuevaCohorte } from '@/cohortes/components/ModalNuevaCohorte';
import { useOpcionesPlanificacion } from '@/cohortes/hooks/useOpcionesPlanificacion';
import type { Cohorte, FiltrosCohortes } from '@/cohortes/tipos';
import { formatearFecha } from '@/lib/formato';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';

type Pestana = 'vigentes' | 'historial' | 'grupos';

export function CohortesPage() {
    const navegar = useNavigate();
    const [pestana, setPestana] = useState<Pestana>('vigentes');
    const [filtros, setFiltros] = useState<FiltrosCohortes>({ vista: 'vigentes', programa: '', estado: '', page: 1 });
    const [creando, setCreando] = useState(false);
    const { opciones, error: errorOpciones } = useOpcionesPlanificacion();
    const { datos, cargando, error } = useConsulta(() => cohortesApi.listar(filtros), [filtros]);

    const historial = filtros.vista === 'historial';

    const cambiarPestana = (destino: Pestana) => {
        setPestana(destino);
        if (destino !== 'grupos') {
            setFiltros({ vista: destino, programa: '', estado: '', page: 1 });
        }
    };

    const columnas: Columna<Cohorte>[] = [
        {
            titulo: 'Cohorte',
            celda: (c) => (
                <div>
                    <Link to={`/cohortes/${c.id}`} className="font-semibold text-primario hover:underline">
                        {c.nombre}
                    </Link>
                    <p className="text-xs text-texto-suave">{c.programa ? `${c.programa.codigo} — ${c.programa.nombre}` : ''}</p>
                </div>
            ),
        },
        { titulo: 'Fechas', celda: (c) => `${formatearFecha(c.fecha_inicio)} – ${formatearFecha(c.fecha_fin)}` },
        { titulo: 'Grupos', celda: (c) => c.grupos_count ?? 0 },
        ...(historial
            ? [
                  { titulo: 'Inscritos', celda: (c: Cohorte) => c.matriculas_count ?? 0 },
                  { titulo: 'Aprobadas', celda: (c: Cohorte) => c.aprobadas_count ?? 0 },
              ]
            : []),
        { titulo: 'Estado', celda: (c) => <InsigniaEstado estado={c.estado} etiqueta={c.estado_etiqueta} /> },
        {
            titulo: 'Acciones',
            celda: (c) => (
                <div className="flex flex-wrap gap-3">
                    <Link to={`/cohortes/${c.id}`} className="font-semibold text-primario hover:underline">
                        Ver
                    </Link>
                    {!historial && (
                        <Link to={`/cohortes/${c.id}/asignar`} className="font-semibold text-primario hover:underline">
                            Asignar
                        </Link>
                    )}
                </div>
            ),
        },
    ];

    const estados = (opciones?.estados_cohorte ?? []).filter((e) => e.historico === historial);
    const pestanas: { clave: Pestana; texto: string }[] = [
        { clave: 'vigentes', texto: `Vigentes${datos ? ` (${datos.totales.vigentes})` : ''}` },
        { clave: 'historial', texto: `Historial${datos ? ` (${datos.totales.historial})` : ''}` },
        { clave: 'grupos', texto: 'Todos los grupos' },
    ];

    return (
        <>
            <EncabezadoPagina
                titulo="Cohortes y grupos"
                descripcion="Planificación operativa: ediciones de cada programa, sus grupos, docentes y horarios."
                acciones={
                    <div className="flex flex-wrap gap-2">
                        <Link to="/grupos/nuevo" className="rounded-tema border border-borde bg-superficie-2 px-4 py-2 font-semibold text-texto hover:bg-borde/60">
                            Nuevo grupo suelto
                        </Link>
                        <Boton onClick={() => setCreando(true)} disabled={!opciones}>
                            Nueva cohorte
                        </Boton>
                    </div>
                }
            />

            {errorOpciones && <Alerta tipo="peligro">{errorOpciones}</Alerta>}

            <div role="tablist" aria-label="Vistas de planificación" className="mb-4 flex flex-wrap gap-1 border-b border-borde">
                {pestanas.map((p) => (
                    <button
                        key={p.clave}
                        type="button"
                        role="tab"
                        aria-selected={pestana === p.clave}
                        onClick={() => cambiarPestana(p.clave)}
                        className={`-mb-px border-b-2 px-4 py-2 font-semibold ${
                            pestana === p.clave ? 'border-primario text-primario' : 'border-transparent text-texto-suave hover:text-texto'
                        }`}
                    >
                        {p.texto}
                    </button>
                ))}
            </div>

            {pestana === 'grupos' ? (
                <ListadoGrupos opciones={opciones} />
            ) : (
                <div className="space-y-4" role="tabpanel">
                    <div className="grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
                        <Selector
                            etiqueta="Programa"
                            vacio="Todos"
                            opciones={(opciones?.programas ?? []).map((p) => ({ valor: p.id, texto: `${p.codigo} — ${p.nombre}` }))}
                            value={filtros.programa}
                            onChange={(e) => setFiltros({ ...filtros, programa: e.target.value, page: 1 })}
                        />
                        <Selector
                            etiqueta="Estado"
                            vacio="Todos"
                            opciones={estados.map((e) => ({ valor: e.valor, texto: e.etiqueta }))}
                            value={filtros.estado}
                            onChange={(e) => setFiltros({ ...filtros, estado: e.target.value, page: 1 })}
                        />
                    </div>

                    {error && <Alerta tipo="peligro">{error}</Alerta>}
                    {cargando && !datos ? (
                        <Cargando />
                    ) : (
                        datos && (
                            <>
                                <Tabla
                                    columnas={columnas}
                                    filas={datos.data}
                                    clave={(c) => c.id}
                                    vacio={historial ? 'Todavía no hay cohortes finalizadas o canceladas.' : 'No hay cohortes vigentes. Crea la primera.'}
                                />
                                <Paginacion meta={datos.meta} alCambiar={(page) => setFiltros({ ...filtros, page })} />
                            </>
                        )
                    )}
                </div>
            )}

            <ModalNuevaCohorte
                abierto={creando}
                programas={opciones?.programas ?? []}
                alCerrar={() => setCreando(false)}
                alCrear={(cohorte, mensaje) => {
                    setCreando(false);
                    navegar(`/cohortes/${cohorte.id}/asignar`, { state: { mensaje } });
                }}
            />
        </>
    );
}
