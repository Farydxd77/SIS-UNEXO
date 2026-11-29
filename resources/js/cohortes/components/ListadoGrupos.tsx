import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alerta, Cargando, Campo, Paginacion, Selector, Tabla, type Columna } from '@/components';
import { gruposApi } from '@/cohortes/api';
import { resumenHorarios } from '@/cohortes/horarios';
import type { FiltrosGrupos, Grupo, OpcionesPlanificacion } from '@/cohortes/tipos';
import { formatearFecha } from '@/lib/formato';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { InsigniaEstado } from './InsigniaEstado';

const filtrosIniciales: FiltrosGrupos = { estado: '', modulo: '', docente: '', desde: '', hasta: '', page: 1 };

/** Todos los grupos (de cohorte o de modulo suelto) con filtros. */
export function ListadoGrupos({ opciones }: { opciones: OpcionesPlanificacion | null }) {
    const [filtros, setFiltros] = useState<FiltrosGrupos>(filtrosIniciales);
    const { datos, cargando, error } = useConsulta(() => gruposApi.listar(filtros), [filtros]);

    const filtrar = (cambio: Partial<FiltrosGrupos>) => setFiltros({ ...filtros, ...cambio, page: 1 });

    const columnas: Columna<Grupo>[] = [
        {
            titulo: 'Grupo',
            celda: (g) => (
                <div>
                    <p className="font-semibold">{g.nombre}</p>
                    <p className="text-xs text-texto-suave">{g.cohorte ? g.cohorte.nombre : 'Módulo suelto'}</p>
                </div>
            ),
        },
        { titulo: 'Docente', celda: (g) => g.docente?.nombre_completo ?? <span className="text-aviso">Sin docente</span> },
        { titulo: 'Fechas', celda: (g) => `${formatearFecha(g.fecha_inicio)} – ${formatearFecha(g.fecha_fin)}` },
        { titulo: 'Horario', celda: (g) => resumenHorarios(g.horarios) },
        { titulo: 'Inscritos', celda: (g) => `${g.inscritos ?? 0} / ${g.cupo_minimo}` },
        { titulo: 'Estado', celda: (g) => <InsigniaEstado estado={g.estado} etiqueta={g.estado_etiqueta} /> },
        {
            titulo: 'Acciones',
            celda: (g) =>
                g.editable ? (
                    <Link to={`/grupos/${g.id}/editar`} className="font-semibold text-primario hover:underline">
                        Editar
                    </Link>
                ) : (
                    <span className="text-texto-suave">Cerrado</span>
                ),
        },
    ];

    return (
        <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <Selector
                    etiqueta="Estado"
                    vacio="Todos"
                    opciones={(opciones?.estados_grupo ?? []).map((e) => ({ valor: e.valor, texto: e.etiqueta }))}
                    value={filtros.estado}
                    onChange={(e) => filtrar({ estado: e.target.value })}
                />
                <Selector
                    etiqueta="Módulo"
                    vacio="Todos"
                    opciones={(opciones?.todos_los_modulos ?? []).map((m) => ({ valor: m.id, texto: m.nombre }))}
                    value={filtros.modulo}
                    onChange={(e) => filtrar({ modulo: e.target.value })}
                />
                <Selector
                    etiqueta="Docente"
                    vacio="Todos"
                    opciones={(opciones?.docentes ?? []).map((d) => ({ valor: d.id, texto: d.nombre_completo }))}
                    value={filtros.docente}
                    onChange={(e) => filtrar({ docente: e.target.value })}
                />
                <Campo etiqueta="Desde" type="date" value={filtros.desde} onChange={(e) => filtrar({ desde: e.target.value })} />
                <Campo etiqueta="Hasta" type="date" value={filtros.hasta} onChange={(e) => filtrar({ hasta: e.target.value })} />
            </div>

            {error && <Alerta tipo="peligro">{error}</Alerta>}
            {cargando && !datos ? (
                <Cargando />
            ) : (
                datos && (
                    <>
                        <Tabla columnas={columnas} filas={datos.data} clave={(g) => g.id} vacio="No hay grupos con esos filtros." />
                        <Paginacion meta={datos.meta} alCambiar={(page) => setFiltros({ ...filtros, page })} />
                    </>
                )
            )}
        </div>
    );
}
